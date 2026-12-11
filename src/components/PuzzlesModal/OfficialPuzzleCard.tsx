import { forwardRef, type CSSProperties } from 'react'
import { useTranslation } from 'react-i18next'
import checkIcon from '../../assets/icons/check.svg'
import { DIFFICULTY_STYLES, type OfficialPuzzle } from '../../data/puzzle/OfficialPuzzle'
import { getPuzzleAssetSource } from '../../data/asset/PuzzleAsset'
import { cssUrl } from '../../utils/cssUrl'
import { DifficultyMarkers } from '../DifficultyMarkers/DifficultyMarkers'
import { Icon } from '../Icon/Icon'

type OfficialPuzzleCardProps = {
  puzzle: OfficialPuzzle
  isCurrent?: boolean
  isCompleted?: boolean
  onSelect: (puzzle: OfficialPuzzle) => void
}

const CROWN_URL = cssUrl(getPuzzleAssetSource('crown'))

/**
 * Card of an official puzzle. Two independent states, on two different visual
 * axes so that they never get mixed up:
 * - completed: golden background + check badge (lasting);
 * - current: light outline around the card, slightly bigger (temporary).
 */
export const OfficialPuzzleCard = forwardRef<HTMLButtonElement, OfficialPuzzleCardProps>(function OfficialPuzzleCard(
  { puzzle, isCurrent = false, isCompleted = false, onSelect },
  ref,
) {
  const { t } = useTranslation('puzzles')
  const { crownColor } = DIFFICULTY_STYLES[puzzle.difficulty]

  const style = {
    '--crown-url': CROWN_URL,
    '--crown-color': crownColor,
  } as CSSProperties

  const label = t('puzzleLabel', {
    id: puzzle.id,
    difficulty: t(`difficulty.${puzzle.difficulty}`),
  })

  return (
    <button
      ref={ref}
      type="button"
      className={`puzzle-card${isCurrent ? ' puzzle-card--current' : ''}${isCompleted ? ' puzzle-card--completed' : ''}`}
      style={style}
      aria-current={isCurrent || undefined}
      aria-label={isCompleted ? `${label}, ${t('completed')}` : label}
      onClick={() => onSelect(puzzle)}
    >
      {isCompleted && (
        <span className="puzzle-card__badge" aria-hidden="true">
          <Icon icon={checkIcon} />
        </span>
      )}

      <span className="puzzle-card__emblem" aria-hidden="true">
        <span className="puzzle-card__crown" />
        <span className="puzzle-card__number">{puzzle.id}</span>
      </span>

      <DifficultyMarkers difficulty={puzzle.difficulty} className="puzzle-card__markers" />
    </button>
  )
})