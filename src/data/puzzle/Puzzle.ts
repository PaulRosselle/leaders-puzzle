import type { Settings } from '../../settings/Settings'
import { COMMUNITY_PUZZLES, sortCommunityPuzzles, type CommunityPuzzle } from './CommunityPuzzle'
import { OFFICIAL_PUZZLES, sortOfficialPuzzles, type OfficialPuzzle } from './OfficialPuzzle'

/** A puzzle of one of the lists of the game (`kind` tells which one). */
export type Puzzle = OfficialPuzzle | CommunityPuzzle
export type PuzzleKind = Puzzle['kind']

/** The settings the order of the lists depends on. */
type SortSettings = Pick<Settings, 'officialPuzzleSort' | 'communityPuzzleSort'>

/**
 * THE order of a list, as chosen by the player. The modal, the arrows of the
 * identity panel and the "next puzzle" of the end of game all use it, so
 * they always agree. Filters, if any one day, go here (the search does not:
 * it only helps finding a puzzle in the modal).
 */
export function getPuzzleSequence(kind: PuzzleKind, settings: SortSettings): readonly Puzzle[] {
  return kind === 'official'
    ? sortOfficialPuzzles(OFFICIAL_PUZZLES, settings.officialPuzzleSort)
    : sortCommunityPuzzles(COMMUNITY_PUZZLES, settings.communityPuzzleSort)
}

/** The hashes are unique across both lists (official first, see CommunityPuzzle). */
export function isSamePuzzle(a: Puzzle | null, b: Puzzle | null): boolean {
  return a !== null && b !== null && a.hash === b.hash
}

/** Puzzle with this initial state: an official one first, then a community one. */
export function findPuzzleByHash(hash: string): Puzzle | null {
  return (
    OFFICIAL_PUZZLES.find((puzzle) => puzzle.hash === hash) ??
    COMMUNITY_PUZZLES.find((puzzle) => puzzle.hash === hash) ??
    null
  )
}

/**
 * Puzzle just before (`-1`) or just after (`1`) the current one, in its own
 * list. No loop: `null` at both ends of the list.
 */
export function getAdjacentPuzzle(current: Puzzle, settings: SortSettings, offset: -1 | 1): Puzzle | null {
  const sequence = getPuzzleSequence(current.kind, settings)
  const index = sequence.findIndex((puzzle) => isSamePuzzle(puzzle, current))
  if (index === -1) return null
  return sequence[index + offset] ?? null
}

/** Puzzle after the current one, in its own list; back to the first one after the last one. */
export function getNextPuzzle(current: Puzzle, settings: SortSettings): Puzzle | null {
  const sequence = getPuzzleSequence(current.kind, settings)
  const index = sequence.findIndex((puzzle) => isSamePuzzle(puzzle, current))
  if (index === -1 || sequence.length < 2) return null
  return sequence[(index + 1) % sequence.length]
}