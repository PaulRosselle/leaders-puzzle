import communityPuzzles from '../../resources/community_puzzles.json'
import type { CommunityPuzzleSort } from '../../settings/Settings'
import { createHash } from '../../utils/hashGameState'
import { GameLoader } from '../parser/import/GameLoader'
import { compareDifficulty, DIFFICULTIES, OFFICIAL_PUZZLES, type Difficulty } from './OfficialPuzzle'

/**
 * Puzzle made by a player, added by hand to `community_puzzles.json`. It has
 * no number: it is known by its `hash` (unique, like the official puzzles),
 * which also keeps its resolution.
 */
export type CommunityPuzzle = {
  /** Added on loading (not in the JSON): tells the two kinds of puzzles apart (see Puzzle). */
  kind: 'community'
  name: string
  author: string
  difficulty: Difficulty
  /** Arguments to put in the URL (e.g. `#white=...&black=...`). */
  data: string
  /** Hash of the initial state (see `createHash`). */
  hash: string
}

const FIELDS = ['name', 'author', 'difficulty', 'data', 'hash'] as const

/**
 * Entries of the JSON that can be used. An entry with a missing or wrong field
 * is left out (the list still works); in development, every problem of the
 * file is reported in the console, so that a typo is seen at once.
 */
function loadCommunityPuzzles(entries: readonly unknown[]): CommunityPuzzle[] {
  const problems: string[] = []
  const puzzles: CommunityPuzzle[] = []

  entries.forEach((entry, index) => {
    const record = (typeof entry === 'object' && entry !== null ? entry : {}) as Record<string, unknown>
    const missing = FIELDS.filter((field) => typeof record[field] !== 'string' || record[field] === '')
    const label = typeof record.name === 'string' ? `"${record.name}"` : `#${index}`

    if (missing.length > 0) {
      problems.push(`${label}: missing or empty field(s) ${missing.join(', ')}`)
      return
    }
    if (!DIFFICULTIES.includes(record.difficulty as Difficulty)) {
      problems.push(`${label}: unknown difficulty "${String(record.difficulty)}" (${DIFFICULTIES.join(', ')})`)
      return
    }

    puzzles.push({
      kind: 'community',
      name: record.name as string,
      author: record.author as string,
      difficulty: record.difficulty as Difficulty,
      data: record.data as string,
      hash: record.hash as string,
    })
  })

  if (import.meta.env.DEV) {
    problems.push(...checkHashes(puzzles))
    if (problems.length > 0) {
      console.warn(`community_puzzles.json:\n- ${problems.join('\n- ')}`)
    }
  }

  return puzzles
}

/** Development only: the hashes must be unique and match the data. */
function checkHashes(puzzles: readonly CommunityPuzzle[]): string[] {
  const problems: string[] = []
  const officialHashes = new Set(OFFICIAL_PUZZLES.map((puzzle) => puzzle.hash))
  const seen = new Set<string>()

  for (const puzzle of puzzles) {
    const label = `"${puzzle.name}"`

    if (officialHashes.has(puzzle.hash)) {
      problems.push(`${label}: same board as an official puzzle (the official one is shown)`)
    }
    if (seen.has(puzzle.hash)) {
      problems.push(`${label}: same hash as another community puzzle`)
    }
    seen.add(puzzle.hash)

    try {
      const history = GameLoader.fromRawState(puzzle.data.replace(/^#/, ''))
      const expected = history !== null ? createHash(history) : null
      if (expected !== puzzle.hash) {
        problems.push(`${label}: the hash does not match the data (expected "${expected}")`)
      }
    } catch (error) {
      problems.push(`${label}: the data cannot be loaded (${String(error)})`)
    }
  }

  return problems
}

export const COMMUNITY_PUZZLES: readonly CommunityPuzzle[] = loadCommunityPuzzles(communityPuzzles as unknown[])

const compareText = (a: string, b: string) => a.localeCompare(b, undefined, { sensitivity: 'base', numeric: true })

/** Each order falls back on the others, so that the result never depends on the file. */
export function sortCommunityPuzzles(puzzles: readonly CommunityPuzzle[], sort: CommunityPuzzleSort): CommunityPuzzle[] {
  const byName = (a: CommunityPuzzle, b: CommunityPuzzle) => compareText(a.name, b.name)
  const byAuthor = (a: CommunityPuzzle, b: CommunityPuzzle) => compareText(a.author, b.author)
  const byDifficulty = (a: CommunityPuzzle, b: CommunityPuzzle) => compareDifficulty(a.difficulty, b.difficulty)

  const comparers = {
    difficulty: [byDifficulty, byName, byAuthor],
    name: [byName, byAuthor, byDifficulty],
    author: [byAuthor, byDifficulty, byName],
  }[sort]

  return [...puzzles].sort((a, b) => {
    for (const compare of comparers) {
      const result = compare(a, b)
      if (result !== 0) return result
    }
    return 0
  })
}