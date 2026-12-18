import { useMemo } from 'react'
import { countCompletedPuzzles, loadCompletedPuzzles } from '../data/puzzle/CompletedPuzzles'
import { getAdjacentPuzzle, type Puzzle } from '../data/puzzle/Puzzle'
import type { CommunityPuzzleSort, OfficialPuzzleSort } from '../settings/Settings'
import type { GameResult } from './useGameController'

type PuzzleProgressInput = {
  /** Current puzzle (null for an imported one that is in no list). */
  puzzle: Puzzle | null
  gameResult: GameResult | null
  /** Order chosen for each list in the settings (see getPuzzleSequence). */
  officialPuzzleSort: OfficialPuzzleSort
  communityPuzzleSort: CommunityPuzzleSort
}

/**
 * Where the current puzzle stands in its list (official or community): the
 * puzzles before and after it, whether it is solved, and the progress of the list.
 */
export function usePuzzleProgress({ puzzle, gameResult, officialPuzzleSort, communityPuzzleSort }: PuzzleProgressInput) {
  // Arrows of the identity panel and "next puzzle" of the end of game modal:
  // same order as the list, no loop (nothing after the last one).
  const previous = useMemo(
    () => (puzzle ? getAdjacentPuzzle(puzzle, { officialPuzzleSort, communityPuzzleSort }, -1) : null),
    [puzzle, officialPuzzleSort, communityPuzzleSort],
  )
  const next = useMemo(
    () => (puzzle ? getAdjacentPuzzle(puzzle, { officialPuzzleSort, communityPuzzleSort }, 1) : null),
    [puzzle, officialPuzzleSort, communityPuzzleSort],
  )

  // Won now, or in a previous game (saved in the storage). With the progress
  // of the list of the current puzzle (the official one for a custom puzzle),
  // for the badge of the "puzzles" button: both are read again after a win.
  const progressList = puzzle?.kind ?? 'official'
  const { solved, progress } = useMemo(() => {
    const completed = loadCompletedPuzzles()
    return {
      solved: puzzle !== null && (gameResult?.playerWon === true || completed.has(puzzle)),
      progress: countCompletedPuzzles(progressList, completed),
    }
  }, [puzzle, progressList, gameResult])

  return { previous, next, solved, progress, progressList }
}