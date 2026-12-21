import { useEffect, useRef, useState } from 'react'
import type { AnimationEvent, CSSProperties, KeyboardEvent, MouseEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { END_GAME_STYLES, EndGameType } from '../../data/asset/EndGameAsset'
import { useBackButton } from '../../hooks/useBackButton'
import { useRestoreFocus } from '../../hooks/useRestoreFocus'
import { trapTab } from '../../utils/focusTrap'
import { isAnimationDisabled } from '../../settings/Settings'
import { Button } from '../Button/Button'
import { CompletedBadge } from '../CompletedBadge/CompletedBadge'
import { EndGameEmblem } from './EndGameEmblem'
import { EndGameFilters } from './EndGameFilters'
import gridIcon from '../../assets/icons/grid.svg'
import restartIcon from '../../assets/icons/restart.svg'
import './EndGameModal.css'

type Phase = 'showing' | 'shown' | 'hiding'

type ActionKey = 'nextPuzzle' | 'allPuzzles' | 'viewBoard' | 'retry'

type EndGameAction = {
  key: ActionKey
  icon?: string
  run: () => void
}

export type EndGameProgress = { readonly completed: number; readonly total: number }

type EndGameModalProps = {
  playerWon: boolean
  /**
   * Illustration of the leader of the player, in shades of gray (see
   * useEndGameAssets). Read once: given only if already decoded, so that it
   * never appears after the modal (undefined: no illustration).
   */
  leaderImage: string | undefined
  /** Progress of the list of the puzzle, after a win only (null otherwise). */
  progress: EndGameProgress | null
  /** Multiplier of the durations (animation speed setting). */
  timeScale: number
  /** After a win, when the puzzle has a next one in its list. */
  onNextPuzzle?: () => void
  /** Called once the modal is closed (the list opens above the board). */
  onAllPuzzles: () => void
  /** After a defeat: called once the modal is closed. */
  onRetry?: () => void
  /** Called once the hide animation is over. */
  onClosed: () => void
}

const prefersReducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches

/**
 * Result of the game: illustration of the leader of the player, title, reason,
 * progress (win) and what to do next. One main action (next puzzle after a
 * win, retry after a defeat), two secondary ones.
 *
 * A card anchored at the bottom of a phone held upright, centered elsewhere
 * (see EndGameModal.css). The veil and its shortcuts are those of `Modal`:
 * Escape, back button or click on the veil go back to the board.
 */
export function EndGameModal({
  playerWon,
  leaderImage: initialLeaderImage,
  progress,
  timeScale,
  onNextPuzzle,
  onAllPuzzles,
  onRetry,
  onClosed,
}: EndGameModalProps) {
  const { t } = useTranslation('endGame')
  // Read at the opening. Animations turned off in the settings: same as reduced motion.
  const [reducedMotion] = useState(() => prefersReducedMotion() || isAnimationDisabled(timeScale))
  // Kept as given at the opening: an illustration ready later would appear late.
  const [leaderImage] = useState(initialLeaderImage)
  // No opening animation with reduced motion: animationend would never fire.
  const [phase, setPhase] = useState<Phase>(reducedMotion ? 'shown' : 'showing')
  const dialogRef = useRef<HTMLDivElement>(null)
  const primaryButtonRef = useRef<HTMLButtonElement>(null)
  // Run once the modal is gone (retry, list of the puzzles).
  const afterCloseRef = useRef<(() => void) | null>(null)

  const finish = () => {
    onClosed()
    afterCloseRef.current?.()
    afterCloseRef.current = null
  }

  const close = (afterClose?: () => void) => {
    if (phase !== 'shown') return
    afterCloseRef.current = afterClose ?? null
    if (reducedMotion) finish() // No hide animation: animationend would never fire.
    else setPhase('hiding')
  }

  // Gives the focus back to the opener once the modal is gone.
  useRestoreFocus()
  // Same as Escape (ignored while the opening animation plays).
  useBackButton(() => close())

  const resultKey = playerWon ? 'victory' : 'defeat'
  const type = playerWon ? EndGameType.Victory : EndGameType.Defeat
  const style = END_GAME_STYLES[type]

  // Main action first. Without a next puzzle, the list of the puzzles takes its place.
  const allPuzzles: EndGameAction = { key: 'allPuzzles', icon: gridIcon, run: () => close(onAllPuzzles) }
  const viewBoard: EndGameAction = { key: 'viewBoard', run: () => close() }
  let actions: EndGameAction[]
  if (!playerWon && onRetry !== undefined) {
    actions = [{ key: 'retry', icon: restartIcon, run: () => close(onRetry) }, allPuzzles, viewBoard]
  } else if (playerWon && onNextPuzzle !== undefined) {
    // The screen is replaced by the next puzzle: no need to hide the modal first.
    actions = [{ key: 'nextPuzzle', run: () => { if (phase === 'shown') onNextPuzzle() } }, allPuzzles, viewBoard]
  } else {
    actions = [allPuzzles, viewBoard]
  }
  const [primary, ...secondaries] = actions

  // On opening, the focus enters the dialog (so Escape works right away),
  // then goes to the main action once it can be used.
  useEffect(() => {
    if (phase === 'showing') dialogRef.current?.focus()
    // Without the focus ring: the game is played with the pointer, the ring
    // shows up as soon as the keyboard is used (Tab, Enter).
    else if (phase === 'shown') primaryButtonRef.current?.focus({ focusVisible: false } as FocusOptions)
  }, [phase])

  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    // Unlike `Modal`, the shortcuts of the game stay active: Ctrl+Z undoes the
    // last move right from the result (the new game closes the modal).

    if (event.key === 'Escape') {
      event.preventDefault()
      close()
      return
    }

    // Keeps the focus inside the dialog.
    trapTab(event, dialogRef.current)
  }

  const handleAnimationEnd = (event: AnimationEvent) => {
    // Only the animation of the veil drives the phases.
    if (event.target !== event.currentTarget) return
    if (phase === 'showing') setPhase('shown')
    else if (phase === 'hiding') finish()
  }

  const handleVeilClick = (event: MouseEvent) => {
    // Click on the veil only (not on the card nor on the illustration).
    if (event.target === event.currentTarget) close()
  }

  return (
    <div
      ref={dialogRef}
      tabIndex={-1}
      className={`end-game end-game--${resultKey} end-game--${phase} ${reducedMotion ? 'end-game--static' : ''}`}
      role="dialog"
      aria-modal="true"
      aria-labelledby="end-game-title"
      aria-describedby="end-game-subtitle"
      style={{ '--end-color': style.color, '--end-game-time': timeScale } as CSSProperties}
      onClick={handleVeilClick}
      onKeyDown={handleKeyDown}
      onAnimationEnd={handleAnimationEnd}
    >
      <div className="end-game__dialog" onClick={handleVeilClick}>
        {leaderImage !== undefined && (
          <div className="end-game__hero">
            <EndGameFilters />
            <EndGameEmblem className="end-game__emblem" />
            <img className="end-game__leader" src={leaderImage} alt="" />
          </div>
        )}

        <div className="end-game__card">
          <h1 id="end-game-title" className="end-game__title">
            {t(`${resultKey}.title`)}
          </h1>
          <p id="end-game-subtitle" className="end-game__subtitle">
            {t(`${resultKey}.subtitle`)}
          </p>

          {playerWon && progress !== null && (
            <p className="end-game__progress">
              <CompletedBadge className="end-game__progress-badge" />
              {t('progress', { completed: progress.completed, total: progress.total })}
            </p>
          )}

          <div className="end-game__actions">
            <Button
              buttonRef={primaryButtonRef}
              className="end-game__button"
              variant="primary"
              size="lg"
              icon={primary.icon}
              onClick={primary.run}
            >
              {t(`actions.${primary.key}`)}
            </Button>
            {secondaries.length > 0 && (
              <div className="end-game__secondary-actions">
                {secondaries.map((action) => (
                  <Button
                    key={action.key}
                    className="end-game__button"
                    variant="secondary"
                    size="lg"
                    icon={action.icon}
                    onClick={action.run}
                  >
                    {t(`actions.${action.key}`)}
                  </Button>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}