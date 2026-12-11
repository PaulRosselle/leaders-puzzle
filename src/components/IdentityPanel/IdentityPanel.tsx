import { useTranslation } from 'react-i18next'
import checkIcon from '../../assets/icons/check.svg'
import chevronLeftIcon from '../../assets/icons/chevron-left.svg'
import chevronRightIcon from '../../assets/icons/chevron-right.svg'
import type { OfficialPuzzle } from '../../data/puzzle/OfficialPuzzle'
import type { PuzzleObjective } from '../../data/puzzle/PuzzleObjective'
import { IconButton } from '../Button/Button'
import { DifficultyMarkers } from '../DifficultyMarkers/DifficultyMarkers'
import { Icon } from '../Icon/Icon'
import './IdentityPanel.css'

type IdentityPanelProps = {
  /** `null` for a custom puzzle (imported or made in the editor). */
  puzzle: OfficialPuzzle | null
  objective: PuzzleObjective
  /** The player has already won this puzzle (now or before). */
  solved: boolean
  /** Puzzles reached by the arrows (`null`: arrow disabled). */
  previous: OfficialPuzzle | null
  next: OfficialPuzzle | null
  onSelectPuzzle: (puzzle: OfficialPuzzle) => void
}

/**
 * Number, difficulty and objective of the current puzzle, with arrows to the
 * previous / next official puzzle. A custom puzzle has no header (no number,
 * no difficulty, nowhere to go): the objective comes first. Laid out in CSS
 * according to its place: side panel (landscape) or top bar (portrait).
 */
export function IdentityPanel({ puzzle, objective, solved, previous, next, onSelectPuzzle }: IdentityPanelProps) {
  const { t } = useTranslation('identity')
  const { t: tPuzzles } = useTranslation('puzzles')

  return (
    <section className="identity" aria-labelledby="identity-title">
      {puzzle ? (
        <div className="identity__header">
          <IconButton
            icon={chevronLeftIcon}
            label={t('previous')}
            title={previous ? t('previousTooltip', { id: previous.id }) : t('previous')}
            variant="outlined"
            className="identity__arrow identity__arrow--previous"
            disabled={previous === null}
            onClick={() => previous && onSelectPuzzle(previous)}
          />

          <div className="identity__title-row">
            <h2 id="identity-title" className="identity__title">
              {/* The short form ("#12") replaces the long one in a narrow panel (see CSS). */}
              <span className="identity__title-long">{t('number', { id: puzzle.id })}</span>
              <span className="identity__title-short">{t('numberShort', { id: puzzle.id })}</span>
            </h2>

            {/* A check in a golden disc, next to the number (compact): its
                label is only in the tooltip and for screen readers. */}
            {solved && (
              <span className="identity__solved" title={t('solved')}>
                <Icon icon={checkIcon} />
                <span className="sr-only">{t('solved')}</span>
              </span>
            )}
          </div>

          <p className={`identity__difficulty identity__difficulty--${puzzle.difficulty.toLowerCase()}`}>
            {/* Read by screen readers instead of the short label and the markers. */}
            <span className="sr-only">
              {t('difficulty', { difficulty: tPuzzles(`difficulty.${puzzle.difficulty}`) })}
            </span>
            <span className="identity__difficulty-label" aria-hidden="true">
              {tPuzzles(`difficulty.${puzzle.difficulty}`)}
            </span>
            <DifficultyMarkers difficulty={puzzle.difficulty} className="identity__markers" />
          </p>

          <IconButton
            icon={chevronRightIcon}
            label={t('next')}
            title={next ? t('nextTooltip', { id: next.id }) : t('next')}
            variant="outlined"
            className="identity__arrow identity__arrow--next"
            disabled={next === null}
            onClick={() => next && onSelectPuzzle(next)}
          />
        </div>
      ) : (
        <h2 id="identity-title" className="sr-only">
          {t('custom')}
        </h2>
      )}

      <div className="identity__objective bar-card">
        <p className="identity__objective-title section-label">{t('objective.title')}</p>
        <p className="identity__objective-text">{t(`objective.${objective}`)}</p>
        <p className="identity__team">
          <span className="identity__team-pawn" aria-hidden="true" />
          {t('team')}
        </p>
      </div>
    </section>
  )
}
