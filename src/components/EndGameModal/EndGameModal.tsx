import { useEffect, useRef, useState } from 'react'
import type { AnimationEvent, CSSProperties, KeyboardEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { END_GAME_LEADERS, END_GAME_STYLES, EndGameType } from '../../data/asset/EndGameAsset'
import type { CharacterType } from '../../gamelogic/enums/CharacterType'
import './EndGameModal.css'
import { useBackButton } from '../../hooks/useBackButton'
import { useRestoreFocus } from '../../hooks/useRestoreFocus'
import { trapTab } from '../../utils/focusTrap'

type Phase = 'showing' | 'shown' | 'hiding'

type EndGameModalProps = {
  playerWon: boolean
  /** Leader of the player (null if not found). */
  leader: CharacterType | null
  onNextPuzzle?: () => void
  /** Called once the hide animation is over. */
  onClosed: () => void
}

const prefersReducedMotion = () =>window.matchMedia('(prefers-reduced-motion: reduce)').matches

export function EndGameModal({ playerWon, leader, onNextPuzzle, onClosed }: EndGameModalProps) {
  const { t } = useTranslation('endGame')
  const [reducedMotion] = useState(prefersReducedMotion)
  const [phase, setPhase] = useState<Phase>('showing')
  const dialogRef = useRef<HTMLDivElement>(null)
  const firstButtonRef = useRef<HTMLButtonElement>(null)

  // Gives the focus back to the opener once the modal is gone.
  useRestoreFocus()
  // Same as Escape (ignored while the opening animation plays).
  useBackButton(() => close())

  const resultKey = playerWon ? 'victory' : 'defeat'
  const type = playerWon ? EndGameType.Victory : EndGameType.Defeat
  const style = END_GAME_STYLES[type]
  const leaderImage = leader !== null ? END_GAME_LEADERS[type][leader] : undefined

  // On opening, the focus enters the dialog (so Escape works right away),
  // then goes to the first button once it can be used.
  useEffect(() => {
    if (phase === 'showing') dialogRef.current?.focus()
    else if (phase === 'shown') firstButtonRef.current?.focus()
  }, [phase])

  const close = () => {
    if (phase !== 'shown') return
    if (reducedMotion) onClosed() // No hide animation: animationend would never fire.
    else setPhase('hiding')
  }

  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key === 'Escape') {
      event.preventDefault()
      close()
      return
    }

    // Keeps the focus inside the dialog.
    trapTab(event, dialogRef.current)
  }

  const handleAnimationEnd = (event: AnimationEvent) => {
    if (event.target !== event.currentTarget) {
      return
    }
    if (phase === 'showing') {
      setPhase('shown')
    } else if (phase === 'hiding') {
      onClosed()
    }
  }

  return (
    <div
      ref={dialogRef}
      tabIndex={-1}
      className={`end-game end-game--${phase}`}
      role="dialog"
      aria-modal="true"
      aria-labelledby="end-game-title"
      style={{ '--end-color': style.color } as CSSProperties}
      onClick={close}
      onKeyDown={handleKeyDown}
      onAnimationEnd={handleAnimationEnd}
    >
      <div className="end-game__stage">
        <div className="end-game__leader-box">
          {leaderImage !== undefined && (
            <img
              className="end-game__leader"
              src={leaderImage}
              alt=""
              style={{ backgroundImage: `url(${style.leaderBackground})` }}
            />
          )}
        </div>

        <div className="end-game__title-bar" />

        <div className="end-game__title-row">
          <img className="end-game__side" src={style.side} alt="" />
          <h1 id="end-game-title" className="end-game__title">
            {t(`${resultKey}.title`)}
          </h1>
          <img className="end-game__side end-game__side--right" src={style.side} alt="" />
        </div>

        <div className="end-game__footer">
          <p className="end-game__subtitle">{t(`${resultKey}.subtitle`)}</p>

          <div className="end-game__actions">
            <button
              ref={firstButtonRef}
              type="button"
              className="end-game__button"
              onClick={(event) => {
                event.stopPropagation()
                close()
              }}
            >
              {t('actions.close')}
            </button>
            {onNextPuzzle !== undefined && (
              <button
                type="button"
                className="end-game__button"
                onClick={(event) => {
                  event.stopPropagation()
                  if (phase === 'shown') onNextPuzzle()
                }}
              >
                {t('actions.nextPuzzle')}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}