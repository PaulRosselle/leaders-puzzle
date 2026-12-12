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
  /** Opens the list of all the puzzles (a click on the name and the difficulty). */
  onOpenPuzzles: () => void
}

/**
 * Name (number or title and author), difficulty and objective of the current
 * puzzle, with arrows to the previous / next puzzle of its list. The name and
 * the difficulty are one button that opens the list of all the puzzles (a
 * shortcut: the toolbar has the main entry). A custom
 * puzzle has no header (no name, no difficulty, nowhere to go): the objective
 * comes first. Laid out in CSS according to its place: side panel
 * (landscape) or top bar (portrait).
 */
export function IdentityPanel({ puzzle, objective, solved, previous, next, onSelectPuzzle, onOpenPuzzles }: IdentityPanelProps) {
  const { t } = useTranslation('identity')
  const { t: tPuzzles } = useTranslation('puzzles')
  const { longName, shortName } = usePuzzleNames()

  const isCommunity = puzzle?.kind === 'community'

  return (
    <section className="identity" aria-labelledby="identity-title">
      {puzzle ? (
        <div className="identity__header">
          <IconButton
            icon={chevronLeftIcon}
            label={t('previous')}
            title={previous ? t('previousTooltip', { name: shortName(previous) }) : t('previous')}
            variant="outlined"
            className="identity__arrow identity__arrow--previous"
            disabled={previous === null}
            onClick={() => previous && onSelectPuzzle(previous)}
          />

          <h2 className="identity__heading">
            {/* Only phrasing content in a button: spans, no paragraphs. A long
                community name is cut: the whole name stays in the tooltip
                (the only one: a tooltip inside the button would hide it). */}
            <button
              type="button"
              className="identity__summary"
              aria-haspopup="dialog"
              title={isCommunity ? `${longName(puzzle)} · ${t('openPuzzlesTooltip')}` : t('openPuzzlesTooltip')}
              onClick={onOpenPuzzles}
            >
              <span className="identity__title-row">
                <span id="identity-title" className="identity__title">
                  {/* The short form ("#12") replaces the long one in a narrow panel (see CSS). */}
                  <span className="identity__title-long">{longName(puzzle)}</span>
                  <span className="identity__title-short">{shortName(puzzle)}</span>
                </span>

                {/* A check in a golden disc, next to the name (compact): its
                    label is only in the tooltip and for screen readers. */}
                {solved && <CompletedBadge className="identity__solved" label={t('solved')} />}
              </span>

              {puzzle.kind === 'community' && (
                <span className="identity__author">{tPuzzles('by', { author: puzzle.author })}</span>
              )}

              <span className={`identity__difficulty identity__difficulty--${puzzle.difficulty.toLowerCase()}`}>
                {/* Read by screen readers instead of the short label and the markers. */}
                <span className="sr-only">
                  {t('difficulty', { difficulty: tPuzzles(`difficulty.${puzzle.difficulty}`) })}
                </span>
                {/* Hidden in a very narrow panel: the markers stay (see CSS). */}
                <span className="identity__difficulty-label" aria-hidden="true">
                  {tPuzzles(`difficulty.${puzzle.difficulty}`)}
                </span>
                <DifficultyMarkers difficulty={puzzle.difficulty} className="identity__markers" />
              </span>

              {/* What the button does, for screen readers (sighted users have the tooltip). */}
              <span className="sr-only">{t('openPuzzles')}</span>
            </button>
          </h2>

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
