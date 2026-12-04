import type { Character } from "../../gamelogic/entities/core/Character";
import type { Game } from "../../gamelogic/entities/projection/Game";
import { CharacterType } from "../../gamelogic/enums/CharacterType";
import { Team } from "../../gamelogic/enums/Team";
import { BoardQuery } from "../../gamelogic/queries/BoardQuery";
import { GameQuery } from "../../gamelogic/queries/GameQuery";
import type { PuzzleError } from "./PuzzleError";

/**
 * Checks that a game built from a puzzle is a valid puzzle.
 *
 * A puzzle is invalid if:
 * 1. It is empty
 * 2. The enemy leader is missing
 * 3. A "one per team" character (Nemesis) is duplicated in a team
 * 4. A leader is already captured or surrounded
 * 5. Several hermits or several cubs are present in the player's team
 * 6. More than one character is transformed into a frog
 *    (or a leader is transformed into a frog)
 */
export class PuzzleValidator {
    /** Types of characters that can only appear once per team. */
    private static readonly ONE_PER_TEAM_TYPES: readonly CharacterType[] = [CharacterType.Nemesis];

    /** Types of characters that come as a pair (at most one of each) in the player's team. */
    private static readonly HERMIT_AND_CUB_TYPES: readonly CharacterType[] = [
        CharacterType.Hermit,
        CharacterType.Cub,
    ];

    private constructor() {
        throw new Error("Cannot instantiate utility class");
    }

    /**
     * @returns every error found, in a stable order (empty if the puzzle is valid).
     */
    public static validate(game: Game): PuzzleError[] {
        const errors: PuzzleError[] = [];

        const characterPositions = BoardQuery.findCharacterPositions(game.getBoard(), null, null);
        if (!characterPositions.some((cp) => cp.character.team === Team.Black)) {
            return [{ code: "emptyPlayerTeam" }];
        }

        PuzzleValidator.checkFrogs(game, errors);

        const playerTeam = GameQuery.getPlayerTeam();

        const leaders: Character[] = [];
        const onePerTeamCharacters: Character[] = [];
        const playerHermitsAndCubs: Character[] = [];

        for (const { character } of characterPositions) {
            if (CharacterType.isLeader(character.characterType)) {
                leaders.push(character);
            }

            const onePerTeamCharacter = PuzzleValidator.getOriginalCharacterIfOfType(game, character, PuzzleValidator.ONE_PER_TEAM_TYPES);
            if (onePerTeamCharacter !== null) {
                onePerTeamCharacters.push(onePerTeamCharacter);
            }

            const hermitOrCub = PuzzleValidator.getOriginalCharacterIfOfType(game, character, PuzzleValidator.HERMIT_AND_CUB_TYPES);
            if (hermitOrCub !== null) {
                playerHermitsAndCubs.push(hermitOrCub);
            }
        }

        for (const team of Team.ALL) {
            if (BoardQuery.findLeaderPosition(game.getBoard(), team) === null) {
                // A leader is not necessary for a puzzle to be valid in the player's team.
                if (team !== playerTeam) {
                    errors.push({ code: "leaderMissing", team });
                }
                continue;
            }

            if (GameQuery.isLeaderCaptured(game, team)) {
                errors.push({ code: "leaderCaptured", team });
            }
            if (GameQuery.isLeaderSurrounded(game, team)) {
                errors.push({ code: "leaderSurrounded", team });
            }
        }

        if (leaders.length > 2 ||
            (leaders.length === 2 && leaders[0].team === leaders[1].team)) {
            errors.push({ code: "oneLeaderPerTeam" });
        }

        PuzzleValidator.checkOnePerTeam(onePerTeamCharacters, errors);

        // At most one hermit and one cub (they come as a pair in the player's team).
        if (playerHermitsAndCubs.length > 2 ||
            (playerHermitsAndCubs.length === 2 &&
                playerHermitsAndCubs[0].characterType === playerHermitsAndCubs[1].characterType)) {
            errors.push({ code: "hermitAndCubLimit" });
        }

        return errors;
    }

    private static checkFrogs(game: Game, errors: PuzzleError[]): void {
        const frogStates = game.getTransformedCharacterStates()
            .filter(state => state.characterAfter.characterType === CharacterType.Frog);

        if (frogStates.length > 1) {
            errors.push({ code: "frogLimit" });
        }
        if (frogStates.some(state => CharacterType.isLeader(state.characterBefore.characterType))) {
            errors.push({ code: "leaderTransformedIntoFrog" });
        }
    }

    /** One error per duplicated character type, whatever the team. */
    private static checkOnePerTeam(characters: readonly Character[], errors: PuzzleError[]): void {
        // TODO - check into account a transformed
        const duplicatedTypes = new Set<CharacterType>();
        const seen = new Set<string>();

        for (const character of characters) {
            const key = `${character.team}:${character.characterType}`;

            if (seen.has(key)) {
                duplicatedTypes.add(character.characterType);
            }
            seen.add(key);
        }

        for (const characterType of duplicatedTypes) {
            errors.push({ code: "onePerTeamCharacter", characterType });
        }
    }
    
    /**
     * Returns the character as it was before any transformation if its type
     * is one of `types`, or `null` otherwise.
     *
     * A character currently transformed (e.g. into a frog) is matched on its
     * original type, so that the restriction still applies to it.
     */
    private static getOriginalCharacterIfOfType(game: Game, character: Character, types: readonly CharacterType[]): Character | null {
        if (types.includes(character.characterType)) {
            return character;
        }

        const transformedState = game.getTransformedState(character.id);
        if (transformedState !== null && types.includes(transformedState.characterBefore.characterType)) {
            return transformedState.characterBefore;
        }
        return null;
    }
}
