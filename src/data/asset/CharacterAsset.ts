import { Team } from '../../gamelogic/enums/Team'
import { CharacterType } from '../../gamelogic/enums/CharacterType'
import { SKIN_ENTRIES } from '../skin/SkinSeries'
import { SkinType } from '../skin/SkinType'

export const TEAM_KEYS = {
  [Team.White]: 'white',
  [Team.Black]: 'black',
} as const satisfies Record<Team, string>

export const CHARACTER_KEYS = {
    [CharacterType.Acrobat]: 'acrobat',
    [CharacterType.Archer]: 'archer',
    [CharacterType.Assassin]: 'assassin',
    [CharacterType.Brewmaster]: 'brewmaster',
    [CharacterType.Bruiser]: 'bruiser',
    [CharacterType.ClawLauncher]: 'claw_launcher',
    [CharacterType.Cub]: 'cub',
    [CharacterType.Hermit]: 'hermit',
    [CharacterType.Illusionist]: 'illusionist',
    [CharacterType.Jailer]: 'jailer',
    [CharacterType.LeaderKing]: 'leader_king',
    [CharacterType.LeaderQueen]: 'leader_queen',
    [CharacterType.Manipulator]: 'manipulator',
    [CharacterType.Nemesis]: 'nemesis',
    [CharacterType.Protector]: 'protector',
    [CharacterType.Rider]: 'rider',
    [CharacterType.RoyalGuard]: 'royal_guard',
    [CharacterType.Vizier]: 'vizier',
    [CharacterType.Wanderer]: 'wanderer',
    [CharacterType.LeaderVermilion]: 'leader_vermilion',
    [CharacterType.Shaman]: 'shaman',
    [CharacterType.Frog]: 'frog',
    [CharacterType.Sniper]: 'sniper',
    [CharacterType.Tactician]: 'tactician',
    [CharacterType.Wisp]: 'wisp',
    [CharacterType.EliteArcher]: 'elite_archer',
} as const satisfies Record<CharacterType, string>

const PIECE_FILES = import.meta.glob<string>('../../assets/pieces/*/*.webp', {
  eager: true,
  query: '?url',
  import: 'default',
})

/** Pieces of the series: `assets/pieces/<team>/<series>/<character>.webp`. */
const SKIN_PIECE_FILES = import.meta.glob<string>('../../assets/pieces/*/*/*.webp', {
  eager: true,
  query: '?url',
  import: 'default',
})

function buildTeamAssets(team: Team): Record<CharacterType, string> {
  const entries = Object.entries(CHARACTER_KEYS).map(([character, fileName]) => {
    const path = `../../assets/pieces/${TEAM_KEYS[team]}/${fileName}.webp`
    const url = PIECE_FILES[path]
    if (url === undefined) {
      throw new Error(`Missing piece asset: ${path}`)
    }
    return [character, url]
  })
  return Object.fromEntries(entries) as Record<CharacterType, string>
}

/** Pieces of the default skin. */
const DEFAULT_PIECES: Record<Team, Record<CharacterType, string>> = {
  [Team.White]: buildTeamAssets(Team.White),
  [Team.Black]: buildTeamAssets(Team.Black),
}

function skinPieceKey(skin: SkinType, team: Team, character: CharacterType): string {
  return `${skin}/${team}/${character}`
}

/** Pieces of the series, for each character they offer (both teams required). */
const SKIN_PIECES = new Map<string, string>()

for (const { skin, character } of SKIN_ENTRIES) {
  for (const team of [Team.White, Team.Black]) {
    const path = `../../assets/pieces/${TEAM_KEYS[team]}/${skin}/${CHARACTER_KEYS[character]}.webp`
    const url = SKIN_PIECE_FILES[path]
    if (url === undefined) {
      throw new Error(`Missing piece asset: ${path}`)
    }
    SKIN_PIECES.set(skinPieceKey(skin, team, character), url)
  }
}

/** URL of the piece of a character, in the given skin (default skin if the series does not offer it). */
export function getPieceSource(team: Team, character: CharacterType, skin: SkinType = SkinType.Default): string {
  if (skin !== SkinType.Default) {
    const url = SKIN_PIECES.get(skinPieceKey(skin, team, character))
    if (url !== undefined) return url
  }
  return DEFAULT_PIECES[team][character]
}
