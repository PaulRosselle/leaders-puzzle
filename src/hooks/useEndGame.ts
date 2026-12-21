import { useMemo } from 'react'
import type { GameContext } from '../gamelogic/entities/states/GameContext'
import { findDefeatedLeaderId } from '../utils/findDefeatedLeader'
import { findPlayerLeader } from '../utils/findPlayerLeader'
import { useEndGameAssets } from './useEndGameAssets'
import { useEndGameSequence } from './useEndGameSequence'
import type { GameResult } from './useGameController'
import { useMediaQuery } from './useMediaQuery'
import { isAnimationDisabled } from '../settings/Settings'

type EndGameInput = {
  context: GameContext | null
  gameResult: GameResult | null
  /** Multiplier of the durations of the animations (setting "animation speed"). */
  timeScale: number
}

/**
 * End of the game: the final position with the mark on the defeated leader
 * (beat), then the modal. A new result (undo, restart) starts it again.
 */
export function useEndGame({ context, gameResult, timeScale }: EndGameInput) {
  // Animations turned off in the settings: same as a system asking for less motion.
  const reducedMotion = useMediaQuery('(prefers-reduced-motion: reduce)') || isAnimationDisabled(timeScale)

  // The illustration of the modal is loaded from the start of the game, so
  // that the modal never waits for it.
  const playerLeader = useMemo(() => findPlayerLeader(context), [context])
  const assets = useEndGameAssets(playerLeader)
  const sequence = useEndGameSequence(gameResult, { timeScale, reducedMotion, ready: assets.ready })

  // Leader of the losing team, marked with a skull (special victories included).
  const defeatedPiece = useMemo(() => {
    if (gameResult === null) return null
    const id = findDefeatedLeaderId(context, gameResult.playerWon)
    return id === null ? null : { id, tone: gameResult.playerWon ? 'victory' as const : 'defeat' as const, timeScale }
  }, [context, gameResult, timeScale])

  return {
    /** Current step, with `skip` and `dismiss` (see useEndGameSequence). */
    sequence,
    /** Opened without waiting any longer: no illustration rather than a late one. */
    leaderImage: assets.ready ? assets.leaderImage : undefined,
    defeatedPiece,
  }
}