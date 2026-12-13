import { useCallback, useEffect, useState } from 'react'
import type { GameResult } from './useGameController'

/**
 * Timing of the end of a game, at normal speed (multiplied by the duration
 * multiplier of the animation speed setting):
 *  - 0 → END_GAME_MARK_MS: as soon as the winning move lands, the defeated leader shakes,
 *    then a skull falls on it (see CharacterPiece.css, which splits this
 *    duration);
 *  - from END_GAME_MARK_MS: the end of game modal comes in.
 */
export const END_GAME_MARK_MS = 800

/**
 * - `none`: no game over;
 * - `beat`: the final position is shown, with the mark on the defeated leader;
 * - `panel`: the end of game modal is shown;
 * - `dismissed`: the player went back to the board (the result stays).
 */
export type EndGamePhase = 'none' | 'beat' | 'panel' | 'dismissed'

type Stage = Exclude<EndGamePhase, 'none'>

type Entry = { readonly result: GameResult; readonly stage: Stage }

type Options = {
  /** Multiplier of the durations (see getAnimationDurationMultiplier). */
  timeScale: number
  /** No beat at all: the modal opens right away. */
  reducedMotion: boolean
}

/**
 * Steps of the end of a game, for one result. A new result (new game, undo,
 * restart) starts the sequence again; no result resets it.
 */
export function useEndGameSequence(gameResult: GameResult | null, { timeScale, reducedMotion }: Options) {
  const [entry, setEntry] = useState<Entry | null>(null)

  // Adjusting state during render (React pattern): the beat starts on the
  // very render that shows the result, never one frame later.
  if ((entry?.result ?? null) !== gameResult) {
    setEntry(gameResult === null ? null : { result: gameResult, stage: reducedMotion ? 'panel' : 'beat' })
  }

  const setStage = useCallback((from: Stage, to: Stage) => {
    setEntry((current) => (current !== null && current.stage === from ? { ...current, stage: to } : current))
  }, [])

  // The timer only depends on the entry: a change of speed during the beat
  // does not restart it.
  const isBeat = entry?.stage === 'beat'
  useEffect(() => {
    if (!isBeat) return
    const timer = window.setTimeout(() => setStage('beat', 'panel'), END_GAME_MARK_MS * timeScale)
    return () => window.clearTimeout(timer)
    // eslint-disable-next-line react-hooks/exhaustive-deps -- see above
  }, [entry, isBeat, setStage])

  /** Shows the modal right away (tap or key during the beat). */
  const skip = useCallback(() => setStage('beat', 'panel'), [setStage])
  /** Back to the board: the modal closes, the result (and its mark) stays. */
  const dismiss = useCallback(() => setStage('panel', 'dismissed'), [setStage])

  const phase: EndGamePhase = entry === null || entry.result !== gameResult ? 'none' : entry.stage

  return { phase, skip, dismiss }
}
