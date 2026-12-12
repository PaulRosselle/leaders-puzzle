import type { GameHistory } from "../../gamelogic/entities/actions/GameHistory";
import type { InteractionTarget } from "../../gamelogic/entities/interactions/InteractionTarget";
import { GameFactory } from "../../gamelogic/factories/GameFactory";
import { BoardQuery } from "../../gamelogic/queries/BoardQuery";
import { GameQuery } from "../../gamelogic/queries/GameQuery";
import type { InteractionRequest } from "../../gamelogic/entities/interactions/InteractionRequest";
import { getClosestTarget } from "../../utils/botUtils";

/**
 * Decides where the opponent's Nemesis goes when it must move (puzzle mode).
 *
 * Implementations hold no game state: the answer only depends on the history and
 * the request, so undoing, replaying or restarting a puzzle always gives the same moves.
 */
export interface NemesisStrategy {
    /**
     * @param gameHistory history of the game at the time of the request
     * @param request the position request of the Nemesis action (at least one legal target)
     * @returns one of the legal targets of the request
     */
    getBlockingTarget(gameHistory: GameHistory, request: InteractionRequest): InteractionTarget;
}

/**
 * Default choice of the Nemesis: the target closest to the player's leader.
 * On equality, the first target of the list wins.
 *
 * @param targets candidate targets, not empty
 */
export function getFallbackTarget(gameHistory: GameHistory, targets: readonly InteractionTarget[]): InteractionTarget {
    if (targets.length === 0) {
        throw new Error("Invalid request for Nemesis action: no target");
    }

    const game = GameFactory.create(gameHistory);
    const enemyLeader = BoardQuery.findLeaderPosition(game.board, GameQuery.getPlayerTeam());
    if (enemyLeader === null) {
        throw new Error("Enemy leader required to initiate a Nemesis action");
    }

    return getClosestTarget(targets, enemyLeader.position);
}
