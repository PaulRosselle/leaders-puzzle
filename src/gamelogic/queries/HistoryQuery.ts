import type { Action } from "../entities/actions/Action";
import { GameHistory } from "../entities/actions/GameHistory";
import { AutoPlayQuery } from "./AutoPlayQuery";

/**
 * Rules on the history of a game.
 *
 * A "move" is the last action of the player together with the actions of
 * auto characters that followed it: they are always undone together.
 */
export class HistoryQuery {
    private constructor() {
        throw new Error("Cannot instantiate utility class");
    }

    /**
     * Index of the first action of the last move (0 if there is only auto actions).
     * Actions from this index to the end are the ones an undo removes.
     */
    public static getLastMoveStartIndex(actions: readonly Action[]): number {
        let index = actions.length;
        while (index > 0) {
            index--;
            if (!AutoPlayQuery.isAutoCancellableAction(actions[index])) {
                break;
            }
        }
        return index;
    }

    /**
     * The history as it was before its last move. Works on a history only:
     * the game it produced is not needed (used once a game is over).
     */
    public static withoutLastMove(history: GameHistory): GameHistory {
        const start = HistoryQuery.getLastMoveStartIndex(history.actions);
        return new GameHistory(history.initialActions, history.actions.slice(0, start));
    }
}