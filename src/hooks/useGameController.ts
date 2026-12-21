import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { flushSync } from 'react-dom'
import { GameController } from '../data/controller/GameController'
import { findPuzzleByHash } from '../data/puzzle/Puzzle'
import type { Action } from '../gamelogic/entities/actions/Action'
import type { ActionMotion } from '../gamelogic/entities/actions/ActionMotion'
import type { MotionSequence } from '../animation/ActionAnimator'
import { GameHistory } from '../gamelogic/entities/actions/GameHistory'
import type { InteractionFeedback } from '../gamelogic/entities/interactions/InteractionFeedback'
import type { InteractionRequest } from '../gamelogic/entities/interactions/InteractionRequest'
import type { InteractionTarget } from '../gamelogic/entities/interactions/InteractionTarget'
import type { GameContext } from '../gamelogic/entities/states/GameContext'
import { GameCancelledError } from '../gamelogic/entities/states/GameCancelledError'
import { InteractionRequestType } from '../gamelogic/enums/interactions/InteractionRequestType'
import { InteractionResultType } from '../gamelogic/enums/interactions/InteractionResultType'
import { createHash } from '../utils/hashGameState'
import { HistoryQuery } from '../gamelogic/queries/HistoryQuery'
import { AutoPlayQuery } from '../gamelogic/queries/AutoPlayQuery'
import { AutoPlayer } from '../data/controller/AutoPlayer'
import { createFallbackNemesisMoves, loadNemesisStrategy } from '../data/controller/NemesisMoves'
import { markPuzzleCompleted } from '../data/puzzle/CompletedPuzzles'
import { getSpecialVictory } from '../data/controller/SpecialVictories'

/** Anything able to play the animation of a motion (see CharacterActionAnimator). */
export type MotionAnimator = {
    /**
     * `commit` makes React render the state after the motion; the animator
     * calls it at the right moment of the animation. `sequence` gives the
     * other motions of the feedback, so that consecutive motions can be chained.
     */
    animateMotion(motion: ActionMotion, commit: () => void, sequence: MotionSequence): Promise<void>
}

export type GameResult = { readonly playerWon: boolean }

export function useGameController(createGameHistory: () => GameHistory | null, animator: MotionAnimator) {
    const [context, setContext] = useState<GameContext | null>(null)
    const [request, setRequest] = useState<InteractionRequest | null>(null)
    const [gameResult, setGameResult] = useState<GameResult | null>(null)
    // Puzzle (official or community) matching the game, known from the first
    // render. Computed on its own history: the effect below needs a fresh one
    // for each game.
    const puzzle = useMemo(() => {
        const gameHistory = createGameHistory()
        return gameHistory !== null ? findPuzzleByHash(createHash(gameHistory)) : null
    }, [createGameHistory])
    // Special victories only exist for the official puzzles. The opposing Nemesis
    // is played automatically for every puzzle of the lists (official or
    // community); in an imported puzzle (unknown hash), the player plays it.
    const officialPuzzle = puzzle?.kind === 'official' ? puzzle : null

    // Actions played since the start of the game (shown in the history panel).
    const [actions, setActions] = useState<readonly Action[]>([])
    const historyLength = actions.length

    // Motions already shown on screen during the current action, but not yet
    // part of `context`: the engine only applies the action to its state at the
    // very end, so `context` stays the "before" state while the action is built.
    const [motions, setMotions] = useState<readonly ActionMotion[]>([])

    // Context once the action being animated is done (sent with its last
    // feedback): the pieces that will no longer be playable lose their
    // highlight from the start of the animation. Dropped with the motions.
    const [contextAfterAction, setContextAfterAction] = useState<GameContext | null>(null)

    // The current request is answered automatically (opposing Nemesis): the
    // player cannot interact with any piece, so none is highlighted.
    const [autoPlaying, setAutoPlaying] = useState(false)

    const controllerRef = useRef<GameController | null>(null)
    // Incremented on each restart: animations of the previous game stop applying their motions.
    const generationRef = useRef(0)
    const restartingRef = useRef(false)
    // Undo clicked while the engine was busy (animation, Nemesis moves...): it
    // is sent with the next request shown to the player, as if the click had
    // been done right then. At most one undo waits; dropped if not legal then.
    const pendingUndoRef = useRef(false)

    useEffect(() => {
        const gameHistory = createGameHistory()
        if (gameHistory === null) return

        const syncHistory = () => setActions([...controller.getCurrentHistory().actions])

        let active = true
        let lastHistoryLength = 0
        // Replaced once the Nemesis moves of a puzzle of the lists are loaded (before the game starts).
        let autoPlayer = new AutoPlayer(null)

        /** Plays each motion of a feedback, one after the other. */
        const playFeedback = async (feedback: InteractionFeedback, contextAfter: GameContext | null): Promise<void> => {
            const generation = generationRef.current
            const isStale = (): boolean => !active || generationRef.current !== generation

            // Rendered before the first motion starts, so that the lost
            // highlights fade out at the same time as the animation begins.
            if (contextAfter !== null && !isStale()) {
                flushSync(() => setContextAfterAction(contextAfter))
            }

            const feedbackMotions = feedback.getActionsMotions()

            for (const [index, motion] of feedbackMotions.entries()) {
                if (isStale()) return

                let committed = false
                const commit = (): void => {
                    if (committed || isStale()) return
                    committed = true
                    flushSync(() => setMotions((previous) => [...previous, motion]))
                }

                try {
                    await animator.animateMotion(motion, commit, { motions: feedbackMotions, index })
                } finally {
                    // Safety net: the motion is always applied, even if the animator
                    // did not handle it or failed (no-op if already committed).
                    commit()
                }
            }
        }

        const controller = new GameController({
            onGameStarted: () => {
                if (!active) return
                pendingUndoRef.current = false
                setContext(controller.getCurrentContext())
                syncHistory();
                setGameResult(null)
            },
            onGameEnded: (playerWon) => {
                if (!active) return
                // The end modal lets the player undo: no automatic undo here.
                pendingUndoRef.current = false
                if (playerWon && puzzle !== null) markPuzzleCompleted(puzzle)
                setContext(controller.getCurrentContext())
                syncHistory();
                setGameResult({ playerWon })
            },
            onActionUndone: () => {
                if (!active) return
                setMotions([])
                setContextAfterAction(null)
                setAutoPlaying(false)
                setContext(controller.getCurrentContext())
                syncHistory();
            },
            onInteractionRequired: (newRequest) => {
                if (!active) return
                const currentContext = controller.getCurrentContext()
                setContext(currentContext)
                syncHistory()

                const isIdle = newRequest.getRequestType() === InteractionRequestType.PlayableCharacterExpected;
                const length = controller.getCurrentHistory().actions.length

                // Requests answered automatically are never shown to the player.
                const autoTarget = autoPlayer.findTarget(newRequest, controller.getCurrentHistory())
                setAutoPlaying(autoTarget !== null)
                if (autoTarget !== null) {
                    controller.selectTarget(newRequest, autoTarget)
                    return
                }

                // Undo clicked during the animation: sent now that the engine
                // accepts it, the request is never shown (the button stays as is).
                if (pendingUndoRef.current) {
                    pendingUndoRef.current = false
                    const legal = newRequest.getLegalResults()
                    if (legal.includes(InteractionResultType.UndoLastAction)) {
                        controller.undoLastAction(newRequest)
                        return
                    }
                    if (legal.includes(InteractionResultType.CancelAction)) {
                        controller.cancelAction(newRequest)
                        return
                    }
                }

                setRequest(newRequest)

                // A new action starts (after the previous one was done, cancelled or
                // undone): `context` is up to date again, so motions are dropped.
                if (isIdle || length !== lastHistoryLength) {
                    setMotions([])
                    setContextAfterAction(null)
                }
                lastHistoryLength = length
            },
            onInteractionCleared: () => {
                if (active) setRequest(null)
            },
            onFeedback: (feedback, completion, contextAfter) => {
                // The game resumes only when complete() is called, whatever happens.
                void playFeedback(feedback, contextAfter)
                    .catch((error) => console.error('Animation error', error))
                    .finally(() => completion.complete())
            },
            onError: (error) => {
                if (error instanceof GameCancelledError) return
                console.error('Game error', error)
            },
        }, {
            victoryCondition: officialPuzzle !== null ? getSpecialVictory(officialPuzzle.id) : null,
        })

        const start = async (): Promise<void> => {
            if (puzzle !== null) {
                try {
                    autoPlayer = new AutoPlayer(await loadNemesisStrategy(puzzle))
                } catch (error) {
                    // The Nemesis is still played automatically, with the fallback only.
                    console.error('Unable to load Nemesis strategy', error)
                    autoPlayer = new AutoPlayer(createFallbackNemesisMoves())
                }
            }

            if (!active) return
            controllerRef.current = controller
            controller.startGame(gameHistory)
        }
        void start()

        return () => {
            active = false
            controllerRef.current = null
            pendingUndoRef.current = false
            setContext(null)
            setRequest(null)
            setMotions([])
            setContextAfterAction(null)
            setAutoPlaying(false)
            setGameResult(null)
            void controller.dispose()
        }
    }, [animator, createGameHistory, puzzle, officialPuzzle])

    const selectTarget = useCallback(
        (target: InteractionTarget) => {
            if (request !== null) controllerRef.current?.selectTarget(request, target)
        },
        [request],
    )

    const cancel = useCallback(() => {
        if (request !== null && request.getLegalResults().includes(InteractionResultType.CancelAction)) {
            controllerRef.current?.cancelAction(request);
        }
    }, [request])

    const legalResults = request?.getLegalResults()
    const canUndoLast = legalResults?.includes(InteractionResultType.UndoLastAction) ?? false
    // Once the game is over there is no request left: the game is replayed up to before its last move.
    const canUndoAfterEnd = gameResult !== null && historyLength > 0
    const engineCanUndo = canUndoLast || canUndoAfterEnd || (legalResults?.includes(InteractionResultType.CancelAction) ?? false)

    // The engine is busy (animation, Nemesis moves, request being answered):
    // there is no request, so `engineCanUndo` is false for a moment. The button
    // keeps its last state instead of blinking; a click is kept for later.
    const busy = context !== null && request === null && gameResult === null
    const [stableCanUndo, setStableCanUndo] = useState(false)
    if (!busy && stableCanUndo !== engineCanUndo) {
        setStableCanUndo(engineCanUndo) // Adjusting state during render (React pattern).
    }
    const canUndo = busy ? stableCanUndo : engineCanUndo

    /** Restarts the game on `gameHistory`; ignored while a restart is in progress. */
    const replay = useCallback((gameHistory: GameHistory) => {
        const controller = controllerRef.current
        if (controller === null || restartingRef.current) return

        restartingRef.current = true
        generationRef.current += 1
        pendingUndoRef.current = false
        setMotions([])
        setContextAfterAction(null)
        setAutoPlaying(false)

        controller
            .restartGame(gameHistory)
            .catch((error) => console.error('Restart error', error))
            .finally(() => {
                restartingRef.current = false
            })
    }, [])

    const undo = useCallback(() => {
        const controller = controllerRef.current
        if (controller === null || !canUndo) return

        if (busy) {
            pendingUndoRef.current = true
        } else if (canUndoAfterEnd) {
            replay(HistoryQuery.withoutLastMove(controller.getCurrentHistory()))
        } else if (request !== null) {
            if (canUndoLast) {
                controller.undoLastAction(request)
            } else {
                controller.cancelAction(request)
            }
        }
    }, [request, busy, canUndo, canUndoLast, canUndoAfterEnd, replay])

    /**
     * Goes back for good to the state just after the action at `index` (the
     * following actions are removed). The reactions of auto characters
     * (Nemesis) to that action are kept: they cannot be separated from it.
     */
    const restoreToAction = useCallback((index: number) => {
        const controller = controllerRef.current
        if (controller === null) return

        const history = controller.getCurrentHistory()
        let end = index + 1
        while (end < history.actions.length && AutoPlayQuery.isAutoCancellableAction(history.actions[end])) {
            end++
        }
        if (end >= history.actions.length) return // Already the current state.

        replay(new GameHistory(history.initialActions, history.actions.slice(0, end)))
    }, [replay])

    const restart = useCallback(() => {
        const gameHistory = createGameHistory() // Fresh history: never reuse a played one.
        if (gameHistory !== null) replay(gameHistory)
    }, [createGameHistory, replay])

    const canRestart = historyLength > 0 || motions.length > 0 || gameResult !== null;

    return { context, request, motions, contextAfterAction, autoPlaying, gameResult, puzzle, officialPuzzle, actions, selectTarget, cancel, undo, canUndo, restart, canRestart, restoreToAction }
}