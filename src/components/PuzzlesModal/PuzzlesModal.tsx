import { useEffect, useMemo, useRef, useState, type KeyboardEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { COMMUNITY_PUZZLES, type CommunityPuzzle } from '../../data/puzzle/CommunityPuzzle'
import { loadCompletedPuzzles } from '../../data/puzzle/CompletedPuzzles'
import { OFFICIAL_PUZZLES, type OfficialPuzzle } from '../../data/puzzle/OfficialPuzzle'
import { getPuzzleSequence, isSamePuzzle, type Puzzle, type PuzzleKind } from '../../data/puzzle/Puzzle'
import { COMMUNITY_PUZZLE_SORTS, OFFICIAL_PUZZLE_SORTS } from '../../settings/Settings'
import { useSettings } from '../../settings/useSettings'
import { Modal } from '../Modal/Modal'
import { CommunityPuzzleCard } from './CommunityPuzzleCard'
import { OfficialPuzzleCard } from './OfficialPuzzleCard'
import { SortMenu } from './SortMenu'
import './PuzzlesModal.css'

type PuzzlesModalProps = {
  /** Puzzle being played (`null` for a custom one). */
  currentPuzzle: Puzzle | null
  /** Receives the code to put in the URL (without the leading `#`). */
  onSelect: (code: string) => void
  onClose: () => void
}

const TABS: readonly PuzzleKind[] = ['official', 'community']

/**
 * Lists of the puzzles, one tab each (official, community): a centered panel
 * on large screens, the whole screen on a phone. Opens on the tab of the
 * current puzzle, brought into view. The sort, in the header, is the one of
 * the tab shown (each list keeps its own).
 */
export function PuzzlesModal({ currentPuzzle, onSelect, onClose }: PuzzlesModalProps) {
  const { t } = useTranslation('puzzles')
  const { settings, updateSettings } = useSettings()
  const { officialPuzzleSort, communityPuzzleSort } = settings

  const [tab, setTab] = useState<PuzzleKind>(currentPuzzle?.kind ?? 'official')
  const [completed] = useState(loadCompletedPuzzles)

  const bodyRef = useRef<HTMLDivElement>(null)
  const currentCardRef = useRef<HTMLButtonElement>(null)
  const tabRefs = useRef<Partial<Record<PuzzleKind, HTMLButtonElement | null>>>({})
  // Focus on opening: the tab shown (WAI-ARIA tabs pattern), rather than the
  // sort button, first in the header.
  const activeTabRef = useRef<HTMLButtonElement | null>(null)

  const officialPuzzles = useMemo(
    () => getPuzzleSequence('official', { officialPuzzleSort, communityPuzzleSort }) as readonly OfficialPuzzle[],
    [officialPuzzleSort, communityPuzzleSort],
  )
  const communityPuzzles = useMemo(
    () => getPuzzleSequence('community', { officialPuzzleSort, communityPuzzleSort }) as readonly CommunityPuzzle[],
    [officialPuzzleSort, communityPuzzleSort],
  )

  const progress = {
    official: { completed: OFFICIAL_PUZZLES.filter(completed.has).length, total: OFFICIAL_PUZZLES.length },
    community: { completed: COMMUNITY_PUZZLES.filter(completed.has).length, total: COMMUNITY_PUZZLES.length },
  }

  // On opening and on each change of tab (not on a new sort): the
  // current puzzle if it is in this tab, the top of the list otherwise.
  useEffect(() => {
    if (currentCardRef.current) currentCardRef.current.scrollIntoView({ block: 'center' })
    else bodyRef.current?.scrollTo({ top: 0 })
  }, [tab])

  const select = (puzzle: Puzzle) => onSelect(puzzle.data.replace(/^#/, ''))

  // Arrows / Home / End move between the tabs (WAI-ARIA tabs pattern).
  const handleTabKeyDown = (event: KeyboardEvent<HTMLButtonElement>) => {
    const index = TABS.indexOf(tab)
    const target = {
      ArrowLeft: TABS[(index - 1 + TABS.length) % TABS.length],
      ArrowRight: TABS[(index + 1) % TABS.length],
      Home: TABS[0],
      End: TABS[TABS.length - 1],
    }[event.key]
    if (target === undefined) return
    event.preventDefault()
    setTab(target)
    tabRefs.current[target]?.focus()
  }

  const cardRef = (puzzle: Puzzle) => (isSamePuzzle(puzzle, currentPuzzle) ? currentCardRef : undefined)

  return (
    <Modal
      labelledBy="puzzles-modal-title"
      onClose={onClose}
      initialFocusRef={activeTabRef}
      panelClassName="puzzles-modal"
      fullscreen
    >
      <header className="puzzles-modal__header">
        <div className="puzzles-modal__sort">
          {tab === 'official' ? (
            <SortMenu
              value={officialPuzzleSort}
              options={OFFICIAL_PUZZLE_SORTS}
              onChange={(sort) => updateSettings({ officialPuzzleSort: sort })}
            />
          ) : (
            <SortMenu
              value={communityPuzzleSort}
              options={COMMUNITY_PUZZLE_SORTS}
              onChange={(sort) => updateSettings({ communityPuzzleSort: sort })}
            />
          )}
        </div>

        <h2 id="puzzles-modal-title" className="puzzles-modal__title">
          {t('title')}
        </h2>

        <button type="button" className="puzzles-modal__close" aria-label={t('close')} onClick={onClose}>
          <svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
            <path d="M6 6l12 12M18 6L6 18" />
          </svg>
        </button>
      </header>

      <div className="puzzles-modal__tabs" role="tablist" aria-label={t('tabs.label')}>
        {TABS.map((kind) => {
          const { completed: done, total } = progress[kind]
          const selected = tab === kind
          return (
            <button
              key={kind}
              ref={(element) => {
                tabRefs.current[kind] = element
                if (selected) activeTabRef.current = element
              }}
              id={`puzzles-tab-${kind}`}
              type="button"
              role="tab"
              aria-selected={selected}
              aria-controls="puzzles-tabpanel"
              tabIndex={selected ? 0 : -1}
              className={`puzzles-modal__tab${selected ? ' puzzles-modal__tab--active' : ''}`}
              onClick={() => setTab(kind)}
              onKeyDown={handleTabKeyDown}
            >
              <span className="puzzles-modal__tab-head">
                <span className="puzzles-modal__tab-label">{t(`tabs.${kind}`)}</span>
                <span className="puzzles-modal__tab-count" aria-hidden="true">
                  {done}/{total}
                </span>
              </span>
              <span className="sr-only">{t('progress', { completed: done, total })}</span>
              <span className="puzzles-modal__tab-progress" aria-hidden="true">
                <span
                  className="puzzles-modal__tab-progress-fill"
                  style={{ width: `${total === 0 ? 0 : (done / total) * 100}%` }}
                />
              </span>
            </button>
          )
        })}
      </div>

      <div
        ref={bodyRef}
        id="puzzles-tabpanel"
        className="puzzles-modal__body"
        role="tabpanel"
        aria-labelledby={`puzzles-tab-${tab}`}
      >
        {tab === 'official' ? (
          <div className="puzzles-modal__grid">
            {officialPuzzles.map((puzzle) => (
              <OfficialPuzzleCard
                key={puzzle.hash}
                ref={cardRef(puzzle)}
                puzzle={puzzle}
                isCurrent={isSamePuzzle(puzzle, currentPuzzle)}
                isCompleted={completed.has(puzzle)}
                onSelect={select}
              />
            ))}
          </div>
        ) : communityPuzzles.length > 0 ? (
          <div className="puzzles-modal__grid puzzles-modal__grid--community">
            {communityPuzzles.map((puzzle) => (
              <CommunityPuzzleCard
                key={puzzle.hash}
                ref={cardRef(puzzle)}
                puzzle={puzzle}
                isCurrent={isSamePuzzle(puzzle, currentPuzzle)}
                isCompleted={completed.has(puzzle)}
                onSelect={select}
              />
            ))}
          </div>
        ) : (
          <p className="puzzles-modal__empty">{t('empty.community')}</p>
        )}
      </div>
    </Modal>
  )
}