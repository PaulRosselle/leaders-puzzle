import type { IGameListener } from "./IGameListener";
import type { Action } from "./entities/actions/Action";
import { ActionHandler } from "./entities/actions/ActionHandler";
import { GameHistory } from "./entities/actions/GameHistory";
import type { Character } from "./entities/core/Character";
import { ActionBuilder } from "./entities/interactions/ActionBuilder";
import { InteractionContext } from "./entities/interactions/InteractionContext";
import { InteractionRequest } from "./entities/interactions/InteractionRequest";
import { InteractionResult } from "./entities/interactions/InteractionResult";
import { InteractionTarget } from "./entities/interactions/InteractionTarget";
import { Game } from "./entities/projection/Game";
import { GameCancelledError } from "./entities/states/GameCancelledError";
import { GameContext } from "./entities/states/GameContext";
import { GameEndedError } from "./entities/states/GameEndedError";
import type { PlayableCharacterPositions } from "./entities/states/PlayableCharacterPositions";
import type { VictoryCondition } from "./entities/states/VictoryCondition";
import { InteractionRequestType } from "./enums/interactions/InteractionRequestType";
import { InteractionResultType } from "./enums/interactions/InteractionResultType";
import { InteractionTargetType } from "./enums/interactions/InteractionTargetType";
import { ActionResolverFactory } from "./factories/ActionResolverFactory";
import { GameFactory } from "./factories/GameFactory";
import { AutoPlayQuery } from "./queries/AutoPlayQuery";
import { BoardQuery } from "./queries/BoardQuery";
import { GameQuery } from "./queries/GameQuery";
import { HistoryQuery } from "./queries/HistoryQuery";
import { PlayabilityQuery } from "./queries/PlayabilityQuery";
import { ContextQuery } from "./queries/ContextQuery";
import type { ActionResolver } from "./resolvers/ActionResolver";

/**
 * Runs the game logic.
 *
 * Owns the mutable game state and talks to the outside world exclusively
 * through an IGameListener. Simplified version: the main loop only runs
 * the actions phase.
 */
export class GameHandler {
    private readonly game: Game;
    private readonly gameHistory: GameHistory;
    private readonly listener: IGameListener;
    private readonly victoryCondition: VictoryCondition | null;

    private started = false;
    private stopped = false;

    public constructor(gameHistory: GameHistory, 
                       listener: IGameListener,
                       victoryCondition: VictoryCondition | null = null) {
        this.game = GameFactory.create(gameHistory);
        this.gameHistory = GameHistory.copy(gameHistory);
        this.listener = listener;
        this.victoryCondition = victoryCondition;
    }

    /**
     * Returns a snapshot of the current game history.
     */
    public getCurrentHistory(): GameHistory {
        return GameHistory.copy(this.gameHistory);
    }

    /**
     * Requests a stop. The loop unwinds at its next checkpoint, or immediately
     * when the controller rejects the interaction the loop is waiting for.
     */
    public stop(): void {
        this.stopped = true;
    }

    private checkStopped(): void {
        if (this.stopped) {
            throw new GameCancelledError();
        }
    }

    /**
     * Returns a snapshot of the current game context.
     */
    private getCurrentContext(): GameContext {
        return new GameContext(this.game, this.gameHistory);
    }

    /**
     * Runs the game until it ends or the handler is stopped.
     * A handler instance can only be run once.
     *
     * The returned promise is rejected only for unexpected failures:
     * stop requests and game endings are handled internally.
     */
    public async runAsync(): Promise<void> {
        if (this.started) {
            throw new Error("GameHandler already running");
        }
        this.started = true;

        try {
            this.checkStopped();
            await this.listener.onGameStarted(this.getCurrentContext());

            // Main loop only exits through GameEndedError or GameCancelledError.
            while (true) {
                this.checkStopped();
                await this.runActionsPhaseAsync();
            }
        } catch (error) {
            if (error instanceof GameCancelledError) {
                return;
            }
            if (error instanceof GameEndedError) {
                await this.notifyGameEnded(error.playerWon);
                return;
            }
            throw error;
        }
    }

    private async notifyGameEnded(playerWon: boolean): Promise<void> {
        try {
            await this.listener.onGameEnded(this.getCurrentContext(), playerWon);
        } catch (error) {
            // Stopped while the listener was handling the end of the game.
            if (!(error instanceof GameCancelledError)) {
                throw error;
            }
        }
    }

    private async runActionsPhaseAsync(): Promise<void> {
        this.checkGameEnded();

        const playable = PlayabilityQuery.getPlayableCharacterPositions(this.game, this.gameHistory);
        const request = this.createSelectionRequest(playable);

        const autoSelectResult = AutoPlayQuery.getAutoSelectResult(request, playable, this.game, this.gameHistory);
        if (autoSelectResult === null) {
            await this.selectAndPlayCharacterAsync(request);
            return;
        }

        const character = this.getPlayableCharacterFromResult(autoSelectResult);
        if (await this.playCharacterAsync(character, true)) {
            return;
        }

        // Cancelling an automatic selection undoes the action that triggered it.
        if (playable.isMandatory) {
            await this.undoLastActionAsync();
        } else {
            await this.selectAndPlayCharacterAsync(request);
        }
    }

    private async selectAndPlayCharacterAsync(request: InteractionRequest): Promise<void> {
        while (true) {
            const result = await this.requestInputAsync(request);

            switch (result.getResultType()) {
                case InteractionResultType.PositionChosen:
                    if (await this.tryPlayCharacterAsync(result)) {
                        return;
                    }
                    break; // No change after a cancellation, we try again to selectAndPlay
                case InteractionResultType.UndoLastAction:
                    await this.undoLastActionAsync();
                    return;
                default:
                    throw new Error(`Invalid interaction result: illegal type "${InteractionResultType[result.getResultType()]}" for actions phase`);
            }
        }
    }

    /** Returns false if another character must be selected. */
    private async tryPlayCharacterAsync(selection: InteractionResult): Promise<boolean> {
        const character = this.getPlayableCharacterFromResult(selection);

        // Computed before playing: a cancelled action never modifies the game.
        const cancelUndoesTrigger = AutoPlayQuery.isAutoPlayableCharacter(character, true);

        if (await this.playCharacterAsync(character)) {
            return true;
        }
        if (!cancelUndoesTrigger) {
            return false;
        }

        await this.undoLastActionAsync();
        return true;
    }

    private createSelectionRequest(playable: PlayableCharacterPositions): InteractionRequest {
        const legalTargets = playable.positions.map(position =>
            new InteractionTarget(InteractionTargetType.PlayableCharacterPosition, position)
        );

        const legalResults = [InteractionResultType.PositionChosen];

        if (this.gameHistory.actions.length > 0) {
            legalResults.push(InteractionResultType.UndoLastAction);
        }

        return new InteractionRequest(
            InteractionRequestType.PlayableCharacterExpected,
            new InteractionContext(),
            legalTargets,
            legalResults
        );
    }

    /**
     * Resolves and executes the action of the selected character by requesting
     * the required inputs until the action is complete or cancelled.
     * A cancelled action is never applied to the game.
     */
    private async playCharacterAsync(playableCharacter: Character, isAutoSelected = false): Promise<boolean> {
        const builder = new ActionBuilder(playableCharacter);
        const resolver = ActionResolverFactory.create(this.game, this.gameHistory, playableCharacter);

        while (true) {
            this.checkStopped();

            if (builder.isBuildCancelled()) {
                return false;
            }

            const request = resolver.getNextInteraction(builder);

            // No further input is required: build and execute the action.
            if (request === null) {
                this.doAction(resolver.buildAction(builder));
                return true;
            }

            const result = await this.requestInputAsync(this.prepareRequest(request, isAutoSelected));

            // The action being built is dropped, the last applied one is undone.
            if (result.getResultType() === InteractionResultType.UndoLastAction) {
                await this.undoLastActionAsync();
                return true;
            }

            if (this.interruptCharacterPlay(result)) {
                return this.switchPlayedCharacterAsync(result);
            }

            await this.addResultAsync(builder, resolver, result);
        }
    }

    private prepareRequest(request: InteractionRequest, isAutoSelected = false): InteractionRequest {
        let preparedRequest = this.withSwitchTargets(request);
        if (isAutoSelected) {
            preparedRequest = this.withUndoResult(preparedRequest);
        }
        return preparedRequest;
    }

    /** Adds the other playable characters to the targets of an action request. */
    private withSwitchTargets(request: InteractionRequest): InteractionRequest {
        const context = request.getContext();
        const excludedIds = [context.getSourceCharacter()?.id, context.getTargetCharacter()?.id];

        // The action's own targets take priority on shared positions.
        const switchTargets = PlayabilityQuery.getPlayableCharacterPositions(this.game, this.gameHistory).positions
            .filter(position =>
                !excludedIds.includes(BoardQuery.getNonNullCharacterAt(this.game.board, position).id) &&
                !request.getLegalTargets().some(target => target.getChosenPosition().equals(position))
            )
            .map(position => new InteractionTarget(InteractionTargetType.PlayableCharacterPosition, position));

        if (switchTargets.length === 0) {
            return request;
        }

        return new InteractionRequest(
            request.getRequestType(),
            request.getContext(),
            [...request.getLegalTargets(), ...switchTargets],
            [...new Set([...request.getLegalResults(), InteractionResultType.PositionChosen])]
        );
    }

    /** Adds undo action within the legal results of an action request. */
    private withUndoResult(request: InteractionRequest): InteractionRequest {
        if (this.gameHistory.actions.length === 0) {
            return request;
        }

        return new InteractionRequest(
            request.getRequestType(),
            request.getContext(),
            request.getLegalTargets(),
            [...new Set([...request.getLegalResults(), InteractionResultType.UndoLastAction])]
        );
    }

    private interruptCharacterPlay(result: InteractionResult): boolean {
        return result.getChosenTarget()?.getTargetType() === InteractionTargetType.PlayableCharacterPosition;
    }

    /** Adds a result to the action being built, along with its feedback if any. */
    private async addResultAsync(builder: ActionBuilder,
        resolver: ActionResolver,
        result: InteractionResult): Promise<void> {
        builder.addResult(result);

        const feedback = resolver.getNextFeedback(builder);
        if (feedback !== null) {
            builder.addFeedback(feedback);
            await this.listener.onFeedback(
                this.getCurrentContext(),
                feedback,
                this.getContextAfterFeedback(builder, resolver)
            );
        }
    }

    /**
     * Returns the context once the action being built is done, if the last
     * feedback completed it (the resolver expects no further interaction).
     * Returns null otherwise: projecting an action still being built would
     * consider it done (see ProjectionQuery).
     */
    private getContextAfterFeedback(builder: ActionBuilder, resolver: ActionResolver): GameContext | null {
        if (builder.isBuildCancelled() || resolver.getNextInteraction(builder) !== null) {
            return null;
        }

        return ContextQuery.getContextAfterAction(this.game, this.gameHistory, resolver.buildAction(builder));
    }

    private async switchPlayedCharacterAsync(selection: InteractionResult): Promise<boolean> {
        // First, the current action is abandoned, and the game stays as it was before it.
        await this.listener.onActionUndone(this.getCurrentContext());
        // A cancellation of the new character action is handled by the next actions phase.
        await this.tryPlayCharacterAsync(selection);
        return true;
    }

    /**
     * Requests an input, then checks that the game was not stopped meanwhile
     * and that the answer satisfies the request contract.
     */
    private async requestInputAsync(request: InteractionRequest): Promise<InteractionResult> {
        this.checkStopped();

        const result = await this.listener.onInputRequired(this.getCurrentContext(), request);

        // An answer arriving after stop() must never be acted upon.
        this.checkStopped();

        if (!request.getLegalResults().includes(result.getResultType())) {
            throw new Error(`Illegal interaction result "${InteractionResultType[result.getResultType()]}"`);
        }

        const target = result.getChosenTarget();
        if (target !== null && !request.getLegalTargets().some(legalTarget => legalTarget.equals(target))) {
            throw new Error(`Illegal interaction target: ${target}`);
        }

        return result;
    }

    /**
     * Applies the action to the game and records it in the history.
     */
    private doAction(action: Action): void {
        new ActionHandler(this.game, action).doAction();
        this.gameHistory.actions.push(action);

        // Every action is a game state change that may trigger the victory condition.
        this.checkGameEnded();
    }

    private async undoLastActionAsync(): Promise<void> {
        if (this.gameHistory.actions.length === 0) {
            throw new Error("Cannot undo an action when no action was done");
        }

        const start = HistoryQuery.getLastMoveStartIndex(this.gameHistory.actions);
        // Most recent action first.
        for (const action of this.gameHistory.actions.splice(start).reverse()) {
            new ActionHandler(this.game, action).undoAction();
        }

        await this.listener.onActionUndone(this.getCurrentContext());
    }

    private checkGameEnded(): void {
        // The use of a custom victory condition disable the standard ending
        if (this.victoryCondition !== null) {
            if (this.victoryCondition.isPlayerVictory(this.game)) {
                throw new GameEndedError(true);
            }
            return;
        }

        const winnerTeam = GameQuery.getWinnerTeam(this.game);

        if (winnerTeam !== null) {
            throw new GameEndedError(winnerTeam === GameQuery.getPlayerTeam());
        }
    }

    private getPlayableCharacterFromResult(result: InteractionResult): Character {
        const target = result.getNonNullChosenTarget();

        if (target.getTargetType() !== InteractionTargetType.PlayableCharacterPosition) {
            throw new Error("Invalid interaction result: playable character missing");
        }

        return BoardQuery.getNonNullCharacterAt(this.game.board, target.getChosenPosition());
    }
}