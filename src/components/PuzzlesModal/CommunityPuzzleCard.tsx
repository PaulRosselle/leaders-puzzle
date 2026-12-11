import { forwardRef, type CSSProperties } from 'react'
import { useTranslation } from 'react-i18next'
import type { CommunityPuzzle } from '../../data/puzzle/CommunityPuzzle'
import { DIFFICULTY_STYLES } from '../../data/puzzle/OfficialPuzzle'
import { getPuzzleAssetSource } from '../../data/asset/PuzzleAsset'
import { cssUrl } from '../../utils/cssUrl'
import { DifficultyMarkers } from '../DifficultyMarkers/DifficultyMarkers'
import { CompletedBadge } from '../CompletedBadge/CompletedBadge'

type CommunityPuzzleCardProps = {
  puzzle: CommunityPuzzle
  isCurrent?: boolean
  isCompleted?: boolean
  onSelect: (puzzle: CommunityPuzzle) => void
}

const CROWN_URL = cssUrl(getPuzzleAssetSource('crown'))

/**
 * Card of a community puzzle: a bit wider than an official one (names are
 * long), name on at most two lines over the crown (in the background, like
 * the number of an official card), author, difficulty. Same states as the
 * official cards (see OfficialPuzzleCard).
 */
export const CommunityPuzzleCard = forwardRef<HTMLButtonElement, CommunityPuzzleCardProps>(function CommunityPuzzleCard(
  { puzzle, isCurrent = false, isCompleted = false, onSelect },
  ref,
) {
  const { t } = useTranslation('puzzles')
  const { crownColor } = DIFFICULTY_STYLES[puzzle.difficulty]

  const style = {
    '--crown-url': CROWN_URL,
    '--crown-color': crownColor,
  } as CSSProperties

  const label = t('communityLabel', {
    name: puzzle.name,
    author: puzzle.author,
    difficulty: t(`difficulty.${puzzle.difficulty}`),
  })

  return (
    <button
      ref={ref}
      type="button"
      className={`puzzle-card puzzle-card--community${isCurrent ? ' puzzle-card--current' : ''}${isCompleted ? ' puzzle-card--completed' : ''}`}
      style={style}
      aria-current={isCurrent || undefined}
      aria-label={isCompleted ? `${label}, ${t('completed')}` : label}
      onClick={() => onSelect(puzzle)}
    >
      {isCompleted && <CompletedBadge className="puzzle-card__badge" />}

      <span className="puzzle-card__emblem" aria-hidden="true">
        <span className="puzzle-card__crown" />
        <span className="puzzle-card__name">{puzzle.name}</span>
      </span>

      <span className="puzzle-card__author" aria-hidden="true">
        {t('by', { author: puzzle.author })}
      </span>

      <DifficultyMarkers difficulty={puzzle.difficulty} className="puzzle-card__markers" />
    </button>
  )
})