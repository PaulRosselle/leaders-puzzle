import { COMMUNITY_PUZZLES } from './CommunityPuzzle'
import { OFFICIAL_PUZZLES } from './OfficialPuzzle'
import type { Puzzle, PuzzleKind } from './Puzzle'

/** Numbers of the official puzzles won (key kept from before the community puzzles). */
const OFFICIAL_STORAGE_KEY = 'leaders.completedPuzzles'
/** Hashes of the community puzzles won (they have no number). */
const COMMUNITY_STORAGE_KEY = 'leaders.completedCommunityPuzzles'

function loadList<T>(key: string, isValid: (value: unknown) => value is T): T[] {
  try {
    const raw = localStorage.getItem(key)
    const saved: unknown = raw === null ? null : JSON.parse(raw)
    return Array.isArray(saved) ? saved.filter(isValid) : []
  } catch {
    // Storage unavailable (private mode...) or corrupted JSON.
    return []
  }
}

const isId = (value: unknown): value is number => Number.isInteger(value)
const isHash = (value: unknown): value is string => typeof value === 'string'

/** Puzzles the player has won, read once (see `loadCompletedPuzzles`). */
export type CompletedPuzzles = {
  has(puzzle: Puzzle): boolean
}

export function loadCompletedPuzzles(): CompletedPuzzles {
  const officialIds = new Set(loadList(OFFICIAL_STORAGE_KEY, isId))
  const communityHashes = new Set(loadList(COMMUNITY_STORAGE_KEY, isHash))

  return {
    has: (puzzle) => (puzzle.kind === 'official' ? officialIds.has(puzzle.id) : communityHashes.has(puzzle.hash)),
  }
}

/** Puzzles won in a list, out of all the puzzles of that list. */
export type PuzzleProgress = { completed: number; total: number }

/**
 * Progress in the list `kind`. The modal of the puzzles and the toolbar both
 * use it, so they always show the same numbers.
 */
export function countCompletedPuzzles(kind: PuzzleKind, completed: CompletedPuzzles = loadCompletedPuzzles()): PuzzleProgress {
  const puzzles: readonly Puzzle[] = kind === 'official' ? OFFICIAL_PUZZLES : COMMUNITY_PUZZLES
  return { completed: puzzles.filter((puzzle) => completed.has(puzzle)).length, total: puzzles.length }
}

export function markPuzzleCompleted(puzzle: Puzzle): void {
  const [key, value, saved] =
    puzzle.kind === 'official'
      ? [OFFICIAL_STORAGE_KEY, puzzle.id, loadList<number | string>(OFFICIAL_STORAGE_KEY, isId)]
      : [COMMUNITY_STORAGE_KEY, puzzle.hash, loadList<number | string>(COMMUNITY_STORAGE_KEY, isHash)]

  if (saved.includes(value)) return

  try {
    localStorage.setItem(key, JSON.stringify([...saved, value]))
  } catch {
    // Nothing to do: the progress simply will not survive a reload.
  }
}