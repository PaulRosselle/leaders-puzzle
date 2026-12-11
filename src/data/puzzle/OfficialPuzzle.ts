import officialPuzzles from '../../resources/official_puzzles.json'
import type { OfficialPuzzleSort } from '../../settings/Settings'

export const DIFFICULTIES = ['Easy', 'Medium', 'Hard', 'Extreme'] as const
export type Difficulty = (typeof DIFFICULTIES)[number]

export type OfficialPuzzle = {
  /** Added on loading (not in the JSON): tells the two kinds of puzzles apart (see Puzzle). */
  kind: 'official'
  id: number
  difficulty: Difficulty
  /** Arguments to put in the URL (e.g. `#white=...&black=...`). */
  data: string
  hash: string
}

type DifficultyStyle = {
  /** Number of filled markers (out of `MAX_DIFFICULTY_LEVEL`). */
  level: number
  /** Tint of the crown (white image, masked). */
  crownColor: string
  /** Blend tint of the golden marker (`null` = no tint). */
  markerTint: string | null
}

export const MAX_DIFFICULTY_LEVEL = DIFFICULTIES.length

export const DIFFICULTY_STYLES: Record<Difficulty, DifficultyStyle> = {
  Easy: { level: 1, crownColor: '#B8B221', markerTint: '#BCFF9E' },
  Medium: { level: 2, crownColor: '#F9B235', markerTint: null },
  Hard: { level: 3, crownColor: '#E67409', markerTint: '#ECA62A' },
  Extreme: { level: 4, crownColor: '#C34200', markerTint: '#C85F00' },
}

export function compareDifficulty(a: Difficulty, b: Difficulty): number {
  return DIFFICULTY_STYLES[a].level - DIFFICULTY_STYLES[b].level
}

export const OFFICIAL_PUZZLES: readonly OfficialPuzzle[] = (officialPuzzles as Omit<OfficialPuzzle, 'kind'>[]).map(
  (puzzle) => ({ ...puzzle, kind: 'official' }),
)

export function sortOfficialPuzzles(puzzles: readonly OfficialPuzzle[], sort: OfficialPuzzleSort): OfficialPuzzle[] {
  return [...puzzles].sort((a, b) => {
    if (sort === 'difficulty') {
      const byDifficulty = compareDifficulty(a.difficulty, b.difficulty)
      if (byDifficulty !== 0) return byDifficulty
    }
    return a.id - b.id
  })
}

export function getLatestPuzzle(): OfficialPuzzle {
  return OFFICIAL_PUZZLES.reduce((latest, puzzle) => (puzzle.id > latest.id ? puzzle : latest))
}