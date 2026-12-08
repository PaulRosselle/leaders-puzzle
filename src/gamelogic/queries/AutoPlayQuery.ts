import type { Action } from "../entities/actions/Action";
import type { GameHistory } from "../entities/actions/GameHistory";
import type { Character } from "../entities/core/Character";
import type { InteractionRequest } from "../entities/interactions/InteractionRequest";
import { InteractionResult } from "../entities/interactions/InteractionResult";
import type { InteractionTarget } from "../entities/interactions/InteractionTarget";
import type { Game } from "../entities/projection/Game";
import type { PlayableCharacterPositions } from "../entities/states/PlayableCharacterPositions";
import { CharacterType } from "../enums/CharacterType";
import { InteractionRequestType } from "../enums/interactions/InteractionRequestType";
import { InteractionResultType } from "../enums/interactions/InteractionResultType";
import { BoardQuery } from "./BoardQuery";
import { CharacterTransformQuery } from "./CharacterTransformQuery";
import { GameQuery } from "./GameQuery";

/**
 * Rules deciding which characters are played automatically (puzzle mode only).
 * Only Nemesis characters are auto-controlled.
 */
export class AutoPlayQuery {
    private constructor() {
        throw new Error("Cannot instantiate utility class");
    }

    public static getAutoSelectResult(request: InteractionRequest,
                                      playable: PlayableCharacterPositions,
                                      game: Game,
                                      gameHistory: GameHistory): InteractionResult | null {
        if (request.getRequestType() !== InteractionRequestType.PlayableCharacterExpected) {
            return null;
        }

        const targets = request.getLegalTargets();
        const target = playable.isMandatory ? 
            (targets.length === 1 ? targets[0] : undefined) :
            AutoPlayQuery.findFollowUpTarget(targets, game, gameHistory);

        return target === undefined ? 
            null : new InteractionResult(InteractionResultType.PositionChosen, request.getContext(), target);
    }

    /**
     * The request asks for a position for an action of an auto character
     * belonging to the opponent of the player.
     */
    public static canAutoPlayCharacter(request: InteractionRequest): boolean {
        return request.getRequestType() === InteractionRequestType.PositionExpected &&
            AutoPlayQuery.isAutoPlayableCharacter(request.getContext().getSourceCharacter(), false);
    }

    /**
     * An action made by an auto character is undone together with the player action that forced it.
     */
    public static isAutoCancellableAction(action: Action): boolean {
        return AutoPlayQuery.isAutoPlayableCharacter(action.srcCharacter, true);
    }

    public static isAutoPlayableCharacter(character: Character | null, ignoreTeam: boolean): boolean {
        return character !== null &&
            AutoPlayQuery.isAutoCharacterType(character) &&
            (ignoreTeam || character.team !== GameQuery.getPlayerTeam());
    }

    private static isAutoCharacterType(character: Character): boolean {
        return character.characterType === CharacterType.Nemesis;
    }

    private static findFollowUpTarget(targets: readonly InteractionTarget[],
                                      game: Game,
                                      gameHistory: GameHistory): InteractionTarget | undefined {
        const previous = gameHistory.actions.at(-1)?.srcCharacter;
        if (previous === undefined || !AutoPlayQuery.isFollowUpCharacterType(game, previous)) {
            return undefined;
        }

        return targets.find(target => {
            const character = BoardQuery.getNonNullCharacterAt(game.board, target.getChosenPosition());
            return character.team === previous.team && AutoPlayQuery.isFollowUpCharacterType(game, character);
        });
    }

    private static isFollowUpCharacterType(game: Game, character: Character): boolean {
        const originalCharacter = CharacterTransformQuery.getOriginalCharacter(game, character);
        return originalCharacter.characterType === CharacterType.Cub ||
            originalCharacter.characterType === CharacterType.Hermit;
    }
}