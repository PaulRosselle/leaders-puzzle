import { Team } from '../../gamelogic/enums/Team'
import { CharacterType } from '../../gamelogic/enums/CharacterType'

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

export const PIECES_ASSETS: Record<Team, Record<CharacterType, string>> = {
  [Team.White]: buildTeamAssets(Team.White),
  [Team.Black]: buildTeamAssets(Team.Black),
}