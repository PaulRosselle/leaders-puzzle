import { useTranslation } from 'react-i18next'
import checkIcon from '../../assets/icons/check.svg'
import chevronLeftIcon from '../../assets/icons/chevron-left.svg'
import chevronRightIcon from '../../assets/icons/chevron-right.svg'
import type { OfficialPuzzle } from '../../data/puzzle/OfficialPuzzle'
import type { PuzzleObjective } from '../../data/puzzle/PuzzleObjective'
import { DifficultyMarkers } from '../DifficultyMarkers/DifficultyMarkers'
import { ToolbarIcon } from '../Toolbar/ToolbarIcon'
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
 * previous / next official puzzle. Laid out in CSS according to its place:
 * side panel (landscape) or top bar (portrait).
 */
export function IdentityPanel({ puzzle, objective, solved, previous, next, onSelectPuzzle }: IdentityPanelProps) {
  const { t } = useTranslation('identity')
  const { t: tPuzzles } = useTranslation('puzzles')

  return (
    <section className="identity" aria-labelledby="identity-title">
      <div className="identity__header">
        <button
          type="button"
          className="identity__arrow"
          aria-label={t('previous')}
          title={previous ? t('previousTooltip', { id: previous.id }) : t('previous')}
          disabled={previous === null}
          onClick={() => previous && onSelectPuzzle(previous)}
        >
          <ToolbarIcon icon={chevronLeftIcon} />
        </button>

        <div className="identity__summary">
          <div className="identity__title-row">
            <h2 id="identity-title" className="identity__title">
              {puzzle ? t('number', { id: puzzle.id }) : t('custom')}
            </h2>

            {solved && (
              <span className="identity__solved" title={t('solved')}>
                <ToolbarIcon icon={checkIcon} />
                <span className="identity__solved-label">{t('solved')}</span>
              </span>
            )}
          </div>

          {puzzle && (
            <p className="identity__difficulty">
              {/* Read by screen readers instead of the markers and the short label. */}
              <span className="identity__sr-only">
                {t('difficulty', { difficulty: tPuzzles(`difficulty.${puzzle.difficulty}`) })}
              </span>
              <DifficultyMarkers difficulty={puzzle.difficulty} className="identity__markers" />
              <span className="identity__difficulty-label" aria-hidden="true">
                {tPuzzles(`difficulty.${puzzle.difficulty}`)}
              </span>
            </p>
          )}
        </div>

        <button
          type="button"
          className="identity__arrow"
          aria-label={t('next')}
          title={next ? t('nextTooltip', { id: next.id }) : t('next')}
          disabled={next === null}
          onClick={() => next && onSelectPuzzle(next)}
        >
          <ToolbarIcon icon={chevronRightIcon} />
        </button>
      </div>

      <div className="identity__objective">
        <p className="identity__objective-title">{t('objective.title')}</p>
        <p className="identity__objective-text">{t(`objective.${objective}`)}</p>
        <p className="identity__team">
          <span className="identity__team-pawn" aria-hidden="true" />
          {t('team')}
        </p>
      </div>
    </section>
  )
}
