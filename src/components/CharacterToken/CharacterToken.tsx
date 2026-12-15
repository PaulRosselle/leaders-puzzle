import { useTranslation } from 'react-i18next'
import { CHARACTER_KEYS, getPieceSource } from '../../data/asset/CharacterAsset'
import { useCharacterSkin } from '../../settings/useCharacterSkin'
import type { Character } from '../../gamelogic/entities/core/Character'
import './CharacterToken.css'

type CharacterTokenProps = {
  character: Character
  className?: string
  /** Decorative when the name is already given by a parent (aria-label...). */
  decorative?: boolean
}

/**
 * Piece of a character outside of the board (same image as CharacterPiece,
 * without its board behaviors). Its size is the one of its box.
 */
export function CharacterToken({ character, className, decorative = false }: CharacterTokenProps) {
  const { t } = useTranslation('pieces')
  const skinOf = useCharacterSkin()

  return (
    <span className={`character-token${className ? ` ${className}` : ''}`}>
      <img
        className="character-token__image"
        src={getPieceSource(character.team, character.characterType, skinOf(character.characterType))}
        alt={decorative ? '' : t(`characters.${CHARACTER_KEYS[character.characterType]}.name`)}
        draggable={false}
      />
    </span>
  )
}
