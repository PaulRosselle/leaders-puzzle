import type { ActionMotion } from "../../gamelogic/entities/actions/ActionMotion";
import type { GameHistory } from "../../gamelogic/entities/actions/GameHistory";
import type { Character } from "../../gamelogic/entities/core/Character";
import type { Position } from "../../gamelogic/entities/core/Position";
import type { InteractionRequest } from "../../gamelogic/entities/interactions/InteractionRequest";
import type { InteractionTarget } from "../../gamelogic/entities/interactions/InteractionTarget";
import { PositionLabelMapper } from "../parser/PositionLabelMapper";
import type { NemesisMoves } from "./NemesisMoves";
import { getFallbackTarget, type NemesisStrategy } from "./NemesisStrategy";

/**
 * Cells the Nemesis must avoid, by stage (labels such as "C3"), as written in
 * `community_puzzles.json` (`nemesisAvoid`).
 *
 * Example: `[["D3"], ["F2"]]` = avoid D3; once the Nemesis has been forced into D3, avoid F2.
 */
export type NemesisAvoidStages = readonly (readonly string[])[];

/**
 * Nemesis that blocks a puzzle by refusing the cells its solution forces it into.
 *
 * For each Nemesis move:
 * 1. pre-computed exception for this exact state, if any (same files as the moves tables);
 * 2. otherwise, the cells of the current stage are removed from the legal targets,
 *    and the fallback choice (closest to the player's leader) is made among the remaining ones;
 * 3. if every target is forbidden, the Nemesis is forced: fallback among all the targets.
 *
 * The current stage is read from the history (no state is kept): it advances each time a move
 * of this Nemesis ended on a cell of the current stage. After the last stage, nothing is avoided.
 */
export class NemesisAvoidance implements NemesisStrategy {
    private readonly stages: readonly (readonly Position[])[];
    private readonly exceptions: NemesisMoves | null;

    /**
     * @param stages cells to avoid by stage; every label must be valid
     * @param exceptions pre-computed moves that take priority, or null
     * @throws Error if a label is invalid or a stage is empty
     */
    public constructor(stages: NemesisAvoidStages, exceptions: NemesisMoves | null) {
        this.stages = stages.map((stage, index) => {
            if (stage.length === 0) {
                throw new Error(`Empty Nemesis avoidance stage #${index + 1}`);
            }
            return stage.map(label => {
                const position = PositionLabelMapper.fromLabel(label);
                if (position === null) {
                    throw new Error(`Invalid Nemesis avoidance cell "${label}"`);
                }
                return position;
            });
        });
        this.exceptions = exceptions;
    }

    public getBlockingTarget(gameHistory: GameHistory, request: InteractionRequest): InteractionTarget {
        const targets = request.getLegalTargets();
        if (targets.length === 0) {
            throw new Error("Invalid request for Nemesis action: no target");
        }

        const exception = this.exceptions?.findPrecomputedTarget(gameHistory, request) ?? null;
        if (exception !== null) {
            return exception;
        }

        const nemesis = request.getContext().getSourceCharacter();
        if (nemesis === null) {
            throw new Error("Nemesis avoidance requires the Nemesis of the request");
        }

        const forbidden = this.stages[this.getCurrentStage(gameHistory, nemesis)];
        if (forbidden === undefined) {
            return getFallbackTarget(gameHistory, targets);
        }

        const allowed = targets.filter(target =>
            !forbidden.some(cell => cell.equals(target.getChosenPosition()))
        );

        return getFallbackTarget(gameHistory, allowed.length > 0 ? allowed : targets);
    }

    /**
     * Index of the stage to apply now: number of stages already completed, i.e. reached in order
     * by moves of this Nemesis. Equal to the number of stages once they are all completed.
     * Only the Nemesis's own moves count: being pushed onto a cell by another character does not.
     */
    private getCurrentStage(gameHistory: GameHistory, nemesis: Character): number {
        let stage = 0;

        for (const action of gameHistory.actions) {
            if (stage >= this.stages.length) {
                break;
            }
            if (action.srcCharacter.id !== nemesis.id) {
                continue;
            }

            const destination = findOwnDestination(action.motions, nemesis);
            if (destination !== null && this.stages[stage].some(cell => cell.equals(destination))) {
                stage++;
            }
        }

        return stage;
    }
}

/** Last destination of the Nemesis itself among the motions of one of its actions. */
function findOwnDestination(motions: readonly ActionMotion[], nemesis: Character): Position | null {
    let destination: Position | null = null;

    for (const motion of motions) {
        for (const target of motion.targets) {
            if (target.character.id === nemesis.id && target.destPos !== null) {
                destination = target.destPos;
            }
        }
    }

    return destination;
}
