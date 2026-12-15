import { CHARACTER_PORTRAITS } from './portrait/CharacterPortrait'
import type { PieceData } from './PieceData'
import type { CharacterType } from '../gamelogic/enums/CharacterType'

/**
 * What the character notification displays. Characters rather than portraits:
 * the portrait shown depends on the skin of the character.
 */
export type CharacterNotificationData = {
  main: CharacterType
  /** Origin character of a transformed piece (e.g. the character behind a Frog). */
  additional: CharacterType | null
}

export function createNotificationData(piece: PieceData): CharacterNotificationData {
  return {
    main: piece.character,
    additional: piece.transformedCharacter !== null ? piece.transformedCharacter.characterType : null,
  }
}

/** Same portraits displayed (the Hermit and the Cub share theirs). */
export function isSameNotificationData(a: CharacterNotificationData, b: CharacterNotificationData): boolean {
  const portrait = (character: CharacterType | null) => (character === null ? null : CHARACTER_PORTRAITS[character])
  return portrait(a.main) === portrait(b.main) && portrait(a.additional) === portrait(b.additional)
}
