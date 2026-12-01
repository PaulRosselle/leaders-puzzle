import type { GameHistory } from "../gamelogic/entities/actions/GameHistory";
import { CharacterPosition } from "../gamelogic/entities/core/CharacterPosition";
import { Position } from "../gamelogic/entities/core/Position";
import type { Game } from "../gamelogic/entities/projection/Game";
import { Team } from "../gamelogic/enums/Team";
import { GameFactory } from "../gamelogic/factories/GameFactory";
import { AbilityQuery } from "../gamelogic/queries/AbilityQuery";
import { BoardQuery } from "../gamelogic/queries/BoardQuery";
import { PlayabilityQuery } from "../gamelogic/queries/PlayabilityQuery";

const SECTION_SEPARATOR = ";";
const TEAM_SEPARATOR = "=";
const BLACK_PREFIX = "b";
const WHITE_PREFIX = "w";

const HASH_ALPHABET = "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz";

const POSITION_COLUMN_OFFSETS = [0, 4, 9, 15, 22, 28, 33];

const FLAG_CAN_ACT = 1;
const FLAG_PLAYABLE = 1 << 1;
const FLAG_MANDATORY = 1 << 2;
const FLAG_CAN_USE_ACTIVE_ABILITY = 1 << 3;
const FLAG_FROGIFIED = 1 << 4;

/**
 * Creates a hash representing the game state for the current turn.
 *
 * Format: `b=<pieces>;w=<pieces>`. Empty team sections are omitted.
 * Each piece is 3 characters wide: character type, position, flags.
 *
 * Flags (bitmask, encoded as one character of HASH_ALPHABET):
 * - bit 0: can still act during the turn
 * - bit 1: playable
 * - bit 2: mandatory (only if playable)
 * - bit 3: can use its active ability (only if playable)
 * - bit 4: frogified (transformed)
 *
 * Must stay strictly identical to the Java GameStateHashUtils.createHash.
 */
export function createHash(gameHistory: GameHistory): string {
    const game = GameFactory.create(gameHistory);

    // Same order as Java. Since pieces are partitioned by team below, the relative
    // order inside each team (type, then q/r/s) is the same as the Java sort.
    const characterPositions = BoardQuery.findCharacterPositions(game.board, null, null)
        .toSorted(CharacterPosition.byCharacterAndCoordinates);

    const playable = PlayabilityQuery.getPlayableCharacterPositions(game, gameHistory);
    const playableKeys = new Set(playable.positions.map(toPositionKey));

    let blackPieces = "";
    let whitePieces = "";

    for (const characterPosition of characterPositions) {
        const { character, position } = characterPosition;

        const flags = computeFlags(
            game,
            gameHistory,
            characterPosition,
            playableKeys.has(toPositionKey(position)),
            playable.isMandatory
        );

        const piece = createCharacterHash(character.characterType) +
            createPositionHash(position) +
            HASH_ALPHABET.charAt(flags);

        if (character.team === Team.Black) {
            blackPieces += piece;
        } else {
            whitePieces += piece;
        }
    }

    const sections: string[] = [];
    if (blackPieces.length > 0) {
        sections.push(BLACK_PREFIX + TEAM_SEPARATOR + blackPieces);
    }
    if (whitePieces.length > 0) {
        sections.push(WHITE_PREFIX + TEAM_SEPARATOR + whitePieces);
    }
    return sections.join(SECTION_SEPARATOR);
}

function toPositionKey(position: Position): string {
    return `${position.getQ()},${position.getR()}`;
}

function computeFlags(game: Game, gameHistory: GameHistory, 
                      { character }: CharacterPosition, 
                      isPlayable: boolean,
                      isMandatory: boolean): number {
    let flags = 0;

    if (AbilityQuery.canAct(game, gameHistory, character)) {
        flags |= FLAG_CAN_ACT;
    }
    if (game.getTransformedState(character.id) != null) {
        flags |= FLAG_FROGIFIED;
    }
    if (isPlayable) {
        flags |= FLAG_PLAYABLE;
        if (isMandatory) {
            flags |= FLAG_MANDATORY;
        }
        if (AbilityQuery.canUseActiveAbility(game, gameHistory, character)) {
            flags |= FLAG_CAN_USE_ACTIVE_ABILITY;
        }
    }
    return flags;
}

/**
 * Converts a character type into its hash character.
 * The numeric enum values must match the Java CharacterType ordinals.
 */
function createCharacterHash(characterType: number): string {
    if (!Number.isInteger(characterType) || characterType < 0 || characterType >= HASH_ALPHABET.length) {
        throw new Error(`Invalid character type for hash: ${characterType}`);
    }
    return HASH_ALPHABET.charAt(characterType);
}

/**
 * Converts an axial position into its hash character.
 * Reproduces the Java conversion (getX / getY) with no "+ 1" offset.
 */
function createPositionHash(position: Position): string {
    const { q, r } = position.coordinates;

    const x = q + Position.HEX_RADIUS;
    const y = r - Math.max(-Position.HEX_RADIUS, -q - Position.HEX_RADIUS);

    if (!Number.isInteger(x) || x < 0 || x >= POSITION_COLUMN_OFFSETS.length) {
        throw new Error(`Invalid position column for hash: ${x}`);
    }

    const index = POSITION_COLUMN_OFFSETS[x] + y;

    if (!Number.isInteger(index) || index < 0 || index >= HASH_ALPHABET.length) {
        throw new Error(`Invalid position index for hash: ${index}`);
    }

    return HASH_ALPHABET.charAt(index);
}