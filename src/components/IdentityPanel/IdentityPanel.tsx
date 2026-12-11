import { useTranslation } from 'react-i18next'
import chevronLeftIcon from '../../assets/icons/chevron-left.svg'
import chevronRightIcon from '../../assets/icons/chevron-right.svg'
import type { Puzzle } from '../../data/puzzle/Puzzle'
import type { PuzzleObjective } from '../../data/puzzle/PuzzleObjective'
import { usePuzzleNames } from '../../hooks/usePuzzleNames'
import { IconButton } from '../Button/Button'
import { CompletedBadge } from '../CompletedBadge/CompletedBadge'
import { DifficultyMarkers } from '../DifficultyMarkers/DifficultyMarkers'
import './IdentityPanel.css'

type IdentityPanelProps = {
  /** `null` for a custom puzzle (imported or made in the editor). */
  puzzle: Puzzle | null
  objective: PuzzleObjective
  /** The player has already won this puzzle (now or before). */
  solved: boolean
  /** Puzzles reached by the arrows, in the list of the current one (`null`: arrow disabled). */
  previous: Puzzle | null
  next: Puzzle | null
  onSelectPuzzle: (puzzle: Puzzle) => void
}

/**
 * Name (number or title and author), difficulty and objective of the current
 * puzzle, with arrows to the previous / next puzzle of its list. A custom
 * puzzle has no header (no name, no difficulty, nowhere to go): the objective
 * comes first. Laid out in CSS according to its place: side panel
 * (landscape) or top bar (portrait).
 */
export function IdentityPanel({ puzzle, objective, solved, previous, next, onSelectPuzzle }: IdentityPanelProps) {
  const { t } = useTranslation('identity')
  const { t: tPuzzles } = useTranslation('puzzles')
  const { longName, shortName } = usePuzzleNames()

  const isCommunity = puzzle?.kind === 'community'

  return (
    <section className="identity" aria-labelledby="identity-title">
      {puzzle ? (
        <div className={`identity__header${isCommunity ? ' identity__header--community' : ''}`}>
          <IconButton
            icon={chevronLeftIcon}
            label={t('previous')}
            title={previous ? t('previousTooltip', { name: shortName(previous) }) : t('previous')}
            variant="outlined"
            className="identity__arrow identity__arrow--previous"
            disabled={previous === null}
            onClick={() => previous && onSelectPuzzle(previous)}
          />

          <div className="identity__title-row">
            {/* A long community name is cut: the whole name stays in the tooltip. */}
            <h2 id="identity-title" className="identity__title" title={isCommunity ? longName(puzzle) : undefined}>
              {/* The short form ("#12") replaces the long one in a narrow panel (see CSS). */}
              <span className="identity__title-long">{longName(puzzle)}</span>
              <span className="identity__title-short">{shortName(puzzle)}</span>
            </h2>

            {/* A check in a golden disc, next to the name (compact): its
                label is only in the tooltip and for screen readers. */}
            {solved && <CompletedBadge className="identity__solved" label={t('solved')} />}
          </div>

          {puzzle.kind === 'community' && (
            <p className="identity__author" title={tPuzzles('by', { author: puzzle.author })}>
              {tPuzzles('by', { author: puzzle.author })}
            </p>
          )}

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
            title={next ? t('nextTooltip', { name: shortName(next) }) : t('next')}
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
