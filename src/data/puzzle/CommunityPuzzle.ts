import communityPuzzles from '../../resources/community_puzzles.json'
import type { CommunityPuzzleSort } from '../../settings/Settings'
import { createHash } from '../../utils/hashGameState'
import type { NemesisAvoidStages } from '../controller/NemesisAvoidance'
import { getCommunityNemesisMovesNames } from '../controller/NemesisMoves'
import { PositionLabelMapper } from '../parser/PositionLabelMapper'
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
  /**
   * Optional: name of the file of pre-computed Nemesis moves, in
   * `resources/nemesis_moves/community/` (without `.json`). Without it, the
   * opposing Nemesis uses the fallback (target closest to the player's leader).
   */
  nemesisMoves?: string
  /**
   * Optional: cells the opposing Nemesis refuses, by stage, for puzzles too big
   * for pre-computed moves (see NemesisAvoidance). E.g. `[["C3"]]`, or
   * `[["D3"], ["F2"]]` to avoid F2 only once the Nemesis has been forced into D3.
   * With `nemesisMoves`, the moves file is used as exceptions.
   */
  nemesisAvoid?: NemesisAvoidStages
}

/** Required fields (`nemesisMoves` and `nemesisAvoid` are optional). */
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

    // A wrong `nemesisMoves` only loses the pre-computed moves: the puzzle stays in the list.
    let nemesisMoves: string | undefined
    if (record.nemesisMoves !== undefined) {
      if (typeof record.nemesisMoves === 'string' && record.nemesisMoves !== '') {
        nemesisMoves = record.nemesisMoves
      } else {
        problems.push(`${label}: "nemesisMoves" must be a non-empty string (ignored)`)
      }
    }

    // A wrong `nemesisAvoid` only loses the avoidance: the puzzle stays in the list.
    let nemesisAvoid: NemesisAvoidStages | undefined
    if (record.nemesisAvoid !== undefined) {
      nemesisAvoid = parseNemesisAvoid(record.nemesisAvoid)
      if (nemesisAvoid === undefined) {
        problems.push(
          `${label}: "nemesisAvoid" must be a non-empty list of non-empty lists of cells, e.g. [["D3"], ["F2"]] (ignored)`,
        )
      }
    }

    puzzles.push({
      kind: 'community',
      name: record.name as string,
      author: record.author as string,
      difficulty: record.difficulty as Difficulty,
      data: record.data as string,
      hash: record.hash as string,
      ...(nemesisMoves !== undefined ? { nemesisMoves } : {}),
      ...(nemesisAvoid !== undefined ? { nemesisAvoid } : {}),
    })
  })

  if (import.meta.env.DEV) {
    problems.push(...checkHashes(puzzles))
    problems.push(...checkNemesisMoves(puzzles))
    if (problems.length > 0) {
      console.warn(`community_puzzles.json:\n- ${problems.join('\n- ')}`)
    }
  }

  return puzzles
}

/**
 * Reads `nemesisAvoid`: a non-empty array of stages, each a non-empty array of valid
 * cell labels. Labels are upper-cased.
 *
 * @returns the stages, or undefined if the value is invalid
 */
function parseNemesisAvoid(value: unknown): NemesisAvoidStages | undefined {
  if (!Array.isArray(value) || value.length === 0) return undefined

  const stages: string[][] = []
  for (const stage of value) {
    if (!Array.isArray(stage) || stage.length === 0) return undefined

    const cells: string[] = []
    for (const cell of stage) {
      if (typeof cell !== 'string' || PositionLabelMapper.fromLabel(cell) === null) return undefined
      cells.push(cell.toUpperCase())
    }
    stages.push(cells)
  }
  return stages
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

/**
 * Development only: each declared Nemesis moves file must exist, and each file
 * of `nemesis_moves/community/` must be used by a puzzle.
 */
function checkNemesisMoves(puzzles: readonly CommunityPuzzle[]): string[] {
  const problems: string[] = []
  const files = new Set(getCommunityNemesisMovesNames())
  const used = new Set<string>()

  for (const puzzle of puzzles) {
    if (puzzle.nemesisMoves === undefined) continue
    used.add(puzzle.nemesisMoves)
    if (!files.has(puzzle.nemesisMoves)) {
      problems.push(
        `"${puzzle.name}": no file nemesis_moves/community/${puzzle.nemesisMoves}.json (the fallback is used)`,
      )
    }
  }

  for (const file of files) {
    if (!used.has(file)) {
      problems.push(`nemesis_moves/community/${file}.json is not used by any community puzzle`)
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