import { useEffect, useMemo, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { OFFICIAL_PUZZLES, sortPuzzles, type OfficialPuzzle } from '../../data/puzzle/OfficialPuzzle'
import { loadCompletedPuzzleIds } from '../../data/puzzle/CompletedPuzzles'
import { PUZZLE_SORTS } from '../../settings/Settings'
import { useSettings } from '../../settings/useSettings'
import { Modal } from '../Modal/Modal'
import { OfficialPuzzleCard } from './OfficialPuzzleCard'
import './PuzzlesModal.css'

type PuzzlesModalProps = {
  currentPuzzleId: number | null
  /** Receives the code to put in the URL (without the leading `#`). */
  onSelect: (code: string) => void
  onClose: () => void
}

/**
 * List of the puzzles: a centered panel on large screens, the whole screen on
 * a phone. The current puzzle is brought into view on opening.
 */
export function PuzzlesModal({ currentPuzzleId, onSelect, onClose }: PuzzlesModalProps) {
  const { t } = useTranslation('puzzles')
  const { settings, updateSettings } = useSettings()
  const currentCardRef = useRef<HTMLButtonElement>(null)

  const sortedPuzzles = useMemo(
    () => sortPuzzles(OFFICIAL_PUZZLES, settings.puzzleSort),
    [settings.puzzleSort],
  )

  const [completedIds] = useState(loadCompletedPuzzleIds)
  const completedCount = OFFICIAL_PUZZLES.filter((puzzle) => completedIds.has(puzzle.id)).length
  const total = OFFICIAL_PUZZLES.length

  // On opening only: the player finds where they are, the list does not jump on a new sort.
  useEffect(() => {
    currentCardRef.current?.scrollIntoView({ block: 'center' })
  }, [])

  const handleSelect = (puzzle: OfficialPuzzle) => onSelect(puzzle.data.replace(/^#/, ''))

  return (
    <Modal labelledBy="puzzles-modal-title" onClose={onClose} panelClassName="puzzles-modal" fullscreen>
      <header className="puzzles-modal__header">
        <h2 id="puzzles-modal-title" className="puzzles-modal__title">
          {t('title')}
        </h2>

        <button type="button" className="puzzles-modal__close" aria-label={t('close')} onClick={onClose}>
          <svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
            <path d="M6 6l12 12M18 6L6 18" />
          </svg>
        </button>
      </header>

      <div className="puzzles-modal__toolbar">
        <div className="puzzles-modal__progress">
          <span className="puzzles-modal__progress-count" aria-hidden="true">
            {completedCount}/{total}
          </span>
          <span className="sr-only">{t('progress', { completed: completedCount, total })}</span>
          <span className="puzzles-modal__progress-bar" aria-hidden="true">
            <span
              className="puzzles-modal__progress-fill"
              style={{ width: `${total === 0 ? 0 : (completedCount / total) * 100}%` }}
            />
          </span>
        </div>

        <div className="puzzles-modal__sort">
          <span id="puzzles-sort-label" className="puzzles-modal__sort-label">
            {t('sort.label')}
          </span>

          <div className="puzzles-modal__sort-options" role="radiogroup" aria-labelledby="puzzles-sort-label">
            {PUZZLE_SORTS.map((sort) => (
              <button
                key={sort}
                type="button"
                role="radio"
                aria-checked={settings.puzzleSort === sort}
                className={`puzzles-modal__sort-option${settings.puzzleSort === sort ? ' puzzles-modal__sort-option--active' : ''}`}
                onClick={() => updateSettings({ puzzleSort: sort })}
              >
                {t(`sort.${sort}`)}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="puzzles-modal__body">
        <div className="puzzles-modal__grid">
          {sortedPuzzles.map((puzzle) => {
            const isCurrent = puzzle.id === currentPuzzleId
            return (
              <OfficialPuzzleCard
                key={puzzle.id}
                ref={isCurrent ? currentCardRef : undefined}
                puzzle={puzzle}
                isCurrent={isCurrent}
                isCompleted={completedIds.has(puzzle.id)}
                onSelect={handleSelect}
              />
            )
          })}
        </div>
      </div>
    </Modal>
  )
}