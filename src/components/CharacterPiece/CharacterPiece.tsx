import { memo, useState } from 'react'
import type { AnimationEvent, MouseEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { CHARACTER_KEYS, getPieceSource } from '../../data/asset/CharacterAsset'
import { useCharacterSkin } from '../../settings/useCharacterSkin'
import { HIGHLIGHT_GRADIENTS } from '../../data/highlight/HighlightGradients'
import type { PieceData } from '../../data/PieceData'
import { cellStyle } from '../../utils/cellStyle'
import './CharacterPiece.css'
import '../Cell/Cell.css'
import { HighlightStatus } from '../../data/highlight/HighlightStatus'
import { useLongPress } from '../../hooks/useLongPress'
import type { HighlightColor } from '../../data/highlight/HighlightColor'
import type { Character } from '../../gamelogic/entities/core/Character'
import type { InteractionTarget } from '../../gamelogic/entities/interactions/InteractionTarget'
import { Icon } from '../Icon/Icon'
import skullIcon from '../../assets/icons/skull.svg'
import { END_GAME_MARK_MS } from '../../hooks/useEndGameSequence'
import { isAnimationDisabled } from '../../settings/Settings'

/**
 * Mark of the leader defeated at the end of the game: the piece shakes and
 * darkens, then a skull falls on it (bone colored after a win, red after a
 * defeat). See CharacterPiece.css.
 */
export type PieceDefeat = {
  tone: 'victory' | 'defeat'
  /** Multiplier of the durations (animation speed setting). 0: the mark is shown at once. */
  timeScale: number
}

type CharacterPieceProps = {
  piece: PieceData
  highlightColor: HighlightColor
  /** Defined only if this piece's position is a legal target of the current request. */
  target?: InteractionTarget
  /** Stable callbacks (no closure created per piece, so the memo below works). */
  onSelectTarget: (target: InteractionTarget) => void
  /** Called after a long press (or a right click) on the piece. */
  onLongPress: (piece: PieceData) => void
  /** Set on the defeated leader once the game is over. */
  defeat?: PieceDefeat
}

function CharacterPieceView({ piece, highlightColor, target, onSelectTarget, onLongPress, defeat }: CharacterPieceProps) {
  const { t } = useTranslation('pieces')
  const { character, team, position, highlightStatus, transformedCharacter } = piece
  const isHighlighted = highlightStatus !== HighlightStatus.Disabled
  const isAnimated = highlightStatus === HighlightStatus.Animated
  const isTargetable = target !== undefined

  // A lost highlight stays on screen while it fades out (see
  // .character-piece__highlight--leaving), then is removed: its rotation
  // never goes on while invisible. Adjusting state during render (React pattern).
  const [shownHighlight, setShownHighlight] = useState({ highlighted: isHighlighted, animated: isAnimated })
  const [leavingHighlight, setLeavingHighlight] = useState<{ animated: boolean } | null>(null)
  if (shownHighlight.highlighted !== isHighlighted || shownHighlight.animated !== isAnimated) {
    setShownHighlight({ highlighted: isHighlighted, animated: isAnimated })
    setLeavingHighlight(
      !isHighlighted && shownHighlight.highlighted ? { animated: shownHighlight.animated } : null,
    )
  }
  const hasHighlightRing = isHighlighted || leavingHighlight !== null
  const isRingAnimated = isHighlighted ? isAnimated : (leavingHighlight?.animated ?? false)

  const handleHighlightAnimationEnd = (event: AnimationEvent<HTMLDivElement>) => {
    if (event.animationName === 'character-piece-highlight-out') {
      setLeavingHighlight(null)
    }
  }
  // Read from the settings: a change of skin renders the pieces again despite the memo.
  const skinOf = useCharacterSkin()

  // The closure is only recreated when the piece is really rendered again;
  // useLongPress keeps the latest callback in a ref.
  const { handlers: longPressHandlers, consumeLongPress } = useLongPress(() => onLongPress(piece))
  const highlightGradient = HIGHLIGHT_GRADIENTS[highlightColor]

  const handleClick = (event: MouseEvent) => {
    // The click that ends a long press is ignored: it must neither select the
    // piece nor reach the board (which would cancel the action).
    if (consumeLongPress()) {
      event.stopPropagation()
      return
    }

    // Not a legal target: the click bubbles up to the board, which cancels the action.
    if (target === undefined) {
      return
    }

    // Prevents the click from bubbling up to the board (which would cancel the action).
    event.stopPropagation()
    onSelectTarget(target)
  }

  return (
    <div
      className={`character-piece cell
        ${isTargetable ? 'character-piece--targetable' : ''}
        ${defeat ? `character-piece--defeated character-piece--defeated-${defeat.tone}` : ''}
        ${defeat && isAnimationDisabled(defeat.timeScale) ? 'character-piece--defeated-static' : ''}`}
      data-piece-id={piece.id}
      style={defeat ? { ...cellStyle(position), '--defeat-duration': `${END_GAME_MARK_MS * defeat.timeScale}ms` } as React.CSSProperties : cellStyle(position)}
      {...longPressHandlers}
      onClick={handleClick}
    >
      {/* Shadow left on the board by a jumping or flying piece (animated by ActionAnimator). */}
      <div className="character-piece__ground-shadow" />
      {/*
        The token: everything drawn as part of the piece (highlight, piece,
        shine, badge). ActionAnimator animates it as a whole, so that the
        highlight always follows the piece (transformation, jump, fade...).
      */}
      <div className="character-piece__token">
        {hasHighlightRing && (
          <div
            className={`character-piece__highlight
              ${isRingAnimated ? 'character-piece__highlight--animated' : ''}
              ${isHighlighted ? '' : 'character-piece__highlight--leaving'}`}
            style={{
              '--piece-highlight-start': highlightGradient.start,
              '--piece-highlight-end': highlightGradient.end,
            } as React.CSSProperties}
            role={isHighlighted ? 'img' : undefined}
            aria-hidden={isHighlighted ? undefined : true}
            aria-label={isHighlighted ? t(isAnimated ? 'highlight.selected' : 'highlight.playable') : undefined}
            onAnimationEnd={handleHighlightAnimationEnd}
          />
        )}
        <div className={`character-piece__content ${isHighlighted ? 'character-piece__content--highlighted' : ''}`}>
          <img
            className="character-piece__layer"
            src={getPieceSource(team, character, skinOf(character))}
            alt={t(`characters.${CHARACTER_KEYS[character]}.name`)}
          />
        </div>
        {isHighlighted && (
          <div className="character-piece__shine">
            <span className="character-piece__shine-band" />
          </div>
        )}
        {transformedCharacter !== null && (
          <div className="character-piece__transformed">
            <div className="character-piece__transformed-content">
              <img
                className="character-piece__layer"
                src={getPieceSource(
                  transformedCharacter.team,
                  transformedCharacter.characterType,
                  skinOf(transformedCharacter.characterType),
                )}
                alt={t(`characters.${CHARACTER_KEYS[transformedCharacter.characterType]}.name`)}
              />
            </div>
          </div>
        )}
      </div>
      {defeat && (
        // Played once, when the mark appears (see CharacterPiece.css).
        <div className="character-piece__defeat" role="img" aria-label={t('defeated')}>
          <Icon icon={skullIcon} className="character-piece__defeat-icon" />
        </div>
      )}
    </div>
  )
}

function sameCharacter(a: Character | null, b: Character | null): boolean {
  if (a === b) return true
  if (a === null || b === null) return false
  return a.id === b.id && a.characterType === b.characterType && a.team === b.team
}

/**
 * `createPieceData` creates new PieceData objects at every render of the app,
 * so the comparison is made field by field, not on the identity of `piece`.
 */
function areEqual(previous: CharacterPieceProps, next: CharacterPieceProps): boolean {
  const a = previous.piece
  const b = next.piece

  return (
    previous.target === next.target &&
    previous.highlightColor === next.highlightColor &&
    previous.onSelectTarget === next.onSelectTarget &&
    previous.onLongPress === next.onLongPress &&
    previous.defeat?.tone === next.defeat?.tone &&
    previous.defeat?.timeScale === next.defeat?.timeScale &&
    a.id === b.id &&
    a.character === b.character &&
    a.team === b.team &&
    a.highlightStatus === b.highlightStatus &&
    a.position.equals(b.position) &&
    sameCharacter(a.transformedCharacter, b.transformedCharacter)
  )
}

export const CharacterPiece = memo(CharacterPieceView, areEqual)