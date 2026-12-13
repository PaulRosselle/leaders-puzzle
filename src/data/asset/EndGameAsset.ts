import { CharacterType } from '../../gamelogic/enums/CharacterType'
import king from '../../assets/endgame/end_game_king.webp'
import queen from '../../assets/endgame/end_game_queen.webp'
import vermilion from '../../assets/endgame/end_game_vermilion.webp'

export enum EndGameType {
  Victory,
  Defeat,
}

export type EndGameStyle = {
  color: string
}

export const END_GAME_STYLES: Record<EndGameType, EndGameStyle> = {
  [EndGameType.Victory]: {
    color: 'var(--app-golden)',
  },
  [EndGameType.Defeat]: {
    color: 'var(--app-red)',
  },
}

/**
 * Leader illustration, in shades of gray: the end of game modal colors it for
 * the result (see EndGameFilters), so one image serves both, and it can be
 * loaded before the result is known.
 */
export const END_GAME_LEADERS: Partial<Record<CharacterType, string>> = {
  [CharacterType.LeaderKing]: king,
  [CharacterType.LeaderQueen]: queen,
  [CharacterType.LeaderVermilion]: vermilion,
}
