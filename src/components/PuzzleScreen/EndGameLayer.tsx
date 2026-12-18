import type { PuzzleProgress } from '../../data/puzzle/CompletedPuzzles'
import type { Puzzle } from '../../data/puzzle/Puzzle'
import type { EndGamePhase } from '../../hooks/useEndGameSequence'
import type { GameResult } from '../../hooks/useGameController'
import { EndGameModal } from '../EndGameModal/EndGameModal'
import { EndGameSkipLayer } from '../EndGameModal/EndGameSkipLayer'

type EndGameLayerProps = {
  gameResult: GameResult | null
  /** Current step of the end of the game, with its controls (see useEndGame). */
  sequence: { phase: EndGamePhase; skip: () => void; dismiss: () => void }
  leaderImage: string | undefined
  /** Progress of the list of the puzzle (null for a puzzle in no list). */
  progress: PuzzleProgress | null
  timeScale: number
  /** Puzzle after this one in its list (null if none). */
  nextPuzzle: Puzzle | null
  onSelectPuzzle: (code: string) => void
  onOpenPuzzles: () => void
  onRetry: () => void
}

/**
 * End of the game, above the board: the layer that skips the beat (final
 * position with the mark on the defeated leader), then the modal.
 */
export function EndGameLayer({
  gameResult,
  sequence,
  leaderImage,
  progress,
  timeScale,
  nextPuzzle,
  onSelectPuzzle,
  onOpenPuzzles,
  onRetry,
}: EndGameLayerProps) {
  if (sequence.phase === 'beat' || sequence.phase === 'waiting') {
    return <EndGameSkipLayer onSkip={sequence.skip} />
  }
  if (gameResult === null || sequence.phase !== 'panel') return null

  const { playerWon } = gameResult
  return (
    <EndGameModal
      playerWon={playerWon}
      leaderImage={leaderImage}
      progress={playerWon ? progress : null}
      timeScale={timeScale}
      onNextPuzzle={playerWon && nextPuzzle ? () => onSelectPuzzle(nextPuzzle.data) : undefined}
      // Opened once the modal is gone, so that the list gives the focus back to the board.
      onAllPuzzles={() => window.setTimeout(onOpenPuzzles)}
      onRetry={playerWon ? undefined : onRetry}
      onClosed={sequence.dismiss}
    />
  )
}