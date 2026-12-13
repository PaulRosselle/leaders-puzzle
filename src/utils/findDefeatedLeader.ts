import type { GameContext } from '../gamelogic/entities/states/GameContext'
import { CharacterType } from '../gamelogic/enums/CharacterType'
import { Team } from '../gamelogic/enums/Team'
import { GameQuery } from '../gamelogic/queries/GameQuery'

/**
 * Id of the leader of the losing team: the opponent's after a win, the
 * player's after a defeat. Null if it is not on the board.
 */
export function findDefeatedLeaderId(context: GameContext | null, playerWon: boolean): string | null {
  if (context === null) return null

  const playerTeam = GameQuery.getPlayerTeam()
  const losingTeam = playerWon ? Team.getOpposite(playerTeam) : playerTeam

  const leader = context
    .getCharacterStates()
    .map((state) => state.getCharacter())
    .find((character) => character.team === losingTeam && CharacterType.isLeader(character.characterType))

  return leader?.id ?? null
}
