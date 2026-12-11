import type { OfficialPuzzle } from './OfficialPuzzle'

/**
 * What the player must do to solve the puzzle (key of the `identity.objective`
 * translations).
 * - `winThisTurn`: capture or surround the opposing leader this turn (default);
 * - `winAtNextTurnStart`: special victory condition, checked at the start of
 *   the next turn (see SpecialVictories).
 */
export type PuzzleObjective = 'winThisTurn' | 'winAtNextTurnStart'

/** Puzzles whose objective is not the default one. Keep in sync with SpecialVictories. */
const SPECIAL_OBJECTIVES: Readonly<Record<number, PuzzleObjective>> = {
  40: 'winAtNextTurnStart',
}

/** Custom puzzles (`null`) always use the default objective. */
export function getPuzzleObjective(puzzle: OfficialPuzzle | null): PuzzleObjective {
  return (puzzle !== null ? SPECIAL_OBJECTIVES[puzzle.id] : undefined) ?? 'winThisTurn'
}
