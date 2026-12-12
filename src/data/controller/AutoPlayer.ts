import type { GameHistory } from "../../gamelogic/entities/actions/GameHistory";
import type { InteractionRequest } from "../../gamelogic/entities/interactions/InteractionRequest";
import type { InteractionTarget } from "../../gamelogic/entities/interactions/InteractionTarget";
import { AutoPlayQuery } from "../../gamelogic/queries/AutoPlayQuery";
import type { NemesisStrategy } from "./NemesisStrategy";

/**
 * Answers the requests that must not be shown to the player (puzzle mode):
 * - the only selectable character is a mandatory Nemesis -> it is selected;
 * - an action of the opponent's Nemesis asks for a position -> the Nemesis strategy answers
 *   (pre-computed moves, avoidance of cells, or fallback; only when a strategy is given, i.e.
 *   puzzles of the lists, official or community; never for an imported puzzle).
 *
 * Contains no state besides the Nemesis strategy and never touches the game.
 */
export class AutoPlayer {
    private readonly nemesisStrategy: NemesisStrategy | null;

    public constructor(nemesisStrategy: NemesisStrategy | null) {
        this.nemesisStrategy = nemesisStrategy;
    }

    /**
     * @param gameHistory history of the game at the time of the request
     * @returns the target to answer with, or null if the player has to answer
     */
    public findTarget(request: InteractionRequest, gameHistory: GameHistory): InteractionTarget | null {
        if (this.nemesisStrategy !== null && AutoPlayQuery.canAutoPlayCharacter(request)) {
            return this.nemesisStrategy.getBlockingTarget(gameHistory, request);
        }

        return null;
    }
}