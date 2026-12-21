import type { Action } from "../entities/actions/Action";
import { ActionHandler } from "../entities/actions/ActionHandler";
import { GameHistory } from "../entities/actions/GameHistory";
import type { Game } from "../entities/projection/Game";
import { GameContext } from "../entities/states/GameContext";

export class ContextQuery {
    private constructor() {
        throw new Error("Cannot instantiate utility class");
    }

    /**
     * Computes the context of the game as it will be once an action is done,
     * without changing the game: the action is applied to the projection,
     * the context is computed, then the projection is restored.
     *
     * The action is added to a copy of the history, so the playability of
     * the characters is the one of the next request (the acting character
     * has acted, a turn may have ended, a character may have to act now...).
     *
     * Only valid for a complete action: an action still being built would be
     * considered as done.
     *
     * @param game The current game projection (restored before returning).
     * @param gameHistory The current history (left unchanged).
     * @param action The complete action to project.
     * @returns The context after the action.
     */
    public static getContextAfterAction(game: Game, gameHistory: GameHistory, action: Action): GameContext {
        const projectedHistory = GameHistory.copy(gameHistory);
        projectedHistory.actions.push(action);

        const actionHandler = new ActionHandler(game, action);
        actionHandler.doAction();

        try {
            return new GameContext(game, projectedHistory);
        } finally {
            // Always restore the original game projection.
            actionHandler.undoAction();
        }
    }
}
