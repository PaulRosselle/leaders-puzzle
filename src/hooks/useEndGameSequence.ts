import { useCallback, useEffect, useState } from 'react'
import type { GameResult } from './useGameController'

/**
 * Timing of the end of a game, at normal speed (multiplied by the duration
 * multiplier of the animation speed setting):
 *  - 0 → END_GAME_MARK_MS: as soon as the winning move lands, the defeated leader shakes,
 *    then a skull falls on it (see CharacterPiece.css, which splits this
 *    duration);
 *  - from END_GAME_MARK_MS: the end of game modal comes in, once its
 *    illustration is ready (at most END_GAME_ASSETS_WAIT_MS later).
 */
export const END_GAME_MARK_MS = 800

/**
 * Longest wait for the illustration of the modal (slow network), after the
 * beat. Not scaled by the animation speed: it is about the network. Past it,
 * the modal opens without the illustration rather than showing it late.
 */
export const END_GAME_ASSETS_WAIT_MS = 1000

/**
 * - `none`: no game over;
 * - `beat`: the final position is shown, with the mark on the defeated leader;
 * - `waiting`: the beat is over, the illustration of the modal is not ready yet;
 * - `panel`: the end of game modal is shown;
 * - `dismissed`: the player went back to the board (the result stays).
 */
export type EndGamePhase = 'none' | 'beat' | 'waiting' | 'panel' | 'dismissed'

type Stage = Exclude<EndGamePhase, 'none'>

type Entry = { readonly result: GameResult; readonly stage: Stage }

type Options = {
  /** Multiplier of the durations (see getAnimationDurationMultiplier). */
  timeScale: number
  /** No beat at all: the modal opens as soon as it is ready. */
  reducedMotion: boolean
  /** The modal has everything it shows (see useEndGameAssets). */
  ready: boolean
}

/**
 * Steps of the end of a game, for one result. A new result (new game, undo,
 * restart) starts the sequence again; no result resets it.
 */
export function useEndGameSequence(gameResult: GameResult | null, { timeScale, reducedMotion, ready }: Options) {
  const [entry, setEntry] = useState<Entry | null>(null)

  // Adjusting state during render (React pattern): the beat starts on the
  // very render that shows the result, never one frame later.
  if ((entry?.result ?? null) !== gameResult) {
    setEntry(gameResult === null ? null : { result: gameResult, stage: reducedMotion ? 'waiting' : 'beat' })
  } else if (entry?.stage === 'waiting' && ready) {
    // Same pattern: the modal opens on the render where the illustration is ready.
    setEntry({ ...entry, stage: 'panel' })
  }

  const setStage = useCallback((from: Stage, to: Stage) => {
    setEntry((current) => (current !== null && current.stage === from ? { ...current, stage: to } : current))
  }, [])

  // The timer only depends on the entry: a change of speed during the beat
  // does not restart it.
  const isBeat = entry?.stage === 'beat'
  useEffect(() => {
    if (!isBeat) return
    const timer = window.setTimeout(() => setStage('beat', 'waiting'), END_GAME_MARK_MS * timeScale)
    return () => window.clearTimeout(timer)
    // eslint-disable-next-line react-hooks/exhaustive-deps -- see above
  }, [entry, isBeat, setStage])

  // Illustration still not ready: the modal opens without it.
  const isWaiting = entry?.stage === 'waiting'
  useEffect(() => {
    if (!isWaiting) return
    const timer = window.setTimeout(() => setStage('waiting', 'panel'), END_GAME_ASSETS_WAIT_MS)
    return () => window.clearTimeout(timer)
  }, [entry, isWaiting, setStage])

  /** Ends the beat right away (tap or key during the beat). */
  const skip = useCallback(() => setStage('beat', 'waiting'), [setStage])
  /** Back to the board: the modal closes, the result (and its mark) stays. */
  const dismiss = useCallback(() => setStage('panel', 'dismissed'), [setStage])

  const phase: EndGamePhase = entry === null || entry.result !== gameResult ? 'none' : entry.stage

  return { phase, skip, dismiss }
}
