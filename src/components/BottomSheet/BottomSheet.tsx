import { useCallback, useEffect, useRef, useState } from 'react'
import type { AnimationEvent, KeyboardEvent, PointerEvent, ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { useBackButton } from '../../hooks/useBackButton'
import { useRestoreFocus } from '../../hooks/useRestoreFocus'
import { getTabbableElements, trapTab } from '../../utils/focusTrap'
import './BottomSheet.css'

type BottomSheetProps = {
  id?: string
  /** Id of the element that gives its title to the sheet. */
  labelledBy: string
  /** Called once the sheet is gone (after its closing animation). */
  onClose: () => void
  children: ReactNode
}

type Phase = 'opening' | 'open' | 'closing'

/** Distance (fraction of the height of the panel) or speed that closes it. */
const CLOSE_DISTANCE_RATIO = 0.3
const CLOSE_SPEED = 0.5 // px / ms
/** Movement before the direction of a gesture is decided. */
const AXIS_THRESHOLD = 8

const prefersReducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches

type Drag = {
  pointerId: number
  startX: number
  startY: number
  startTime: number
  axis: 'undecided' | 'vertical' | 'other'
  offset: number
}

/**
 * Panel sliding up from the bottom of the screen. Closed by the back button,
 * a tap outside, a swipe down, Escape or its handle. Unmounting it directly
 * (without `onClose`) closes it without animation, e.g. when a modal replaces it.
 */
export function BottomSheet({ id, labelledBy, onClose, children }: BottomSheetProps) {
  const { t } = useTranslation('toolbar')
  const [reducedMotion] = useState(prefersReducedMotion)
  // No opening animation with reduced motion: open right away.
  const [phase, setPhase] = useState<Phase>(() => (reducedMotion ? 'open' : 'opening'))
  const panelRef = useRef<HTMLDivElement>(null)
  const dragRef = useRef<Drag | null>(null)
  const draggedRef = useRef(false) // The click that ends a drag is ignored.

  useRestoreFocus()

  const requestClose = useCallback(() => {
    if (reducedMotion) onClose()
    else setPhase('closing')
  }, [onClose, reducedMotion])

  useBackButton(requestClose)

  useEffect(() => {
    getTabbableElements(panelRef.current)[0]?.focus({ preventScroll: true })
  }, [])

  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    // The shortcuts of the game (Ctrl+Z...) must not act while the sheet is open.
    event.stopPropagation()

    if (event.key === 'Escape') {
      event.preventDefault()
      requestClose()
      return
    }
    trapTab(event, panelRef.current)
  }

  const handleAnimationEnd = (event: AnimationEvent<HTMLDivElement>) => {
    if (event.target !== event.currentTarget) return
    if (phase === 'opening') setPhase('open')
    else if (phase === 'closing') onClose()
  }

  // ---------- Swipe down ----------

  const setOffset = (offset: number, animated: boolean) => {
    const panel = panelRef.current
    if (panel === null) return
    panel.classList.toggle('bottom-sheet__panel--settling', animated)
    panel.style.setProperty('--sheet-drag', `${offset}px`)
  }

  const handlePointerDown = (event: PointerEvent<HTMLDivElement>) => {
    if (phase !== 'open' || !event.isPrimary || event.button !== 0) return
    draggedRef.current = false
    dragRef.current = {
      pointerId: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      startTime: event.timeStamp,
      axis: 'undecided',
      offset: 0,
    }
  }

  const handlePointerMove = (event: PointerEvent<HTMLDivElement>) => {
    const drag = dragRef.current
    if (drag === null || drag.pointerId !== event.pointerId) return

    const dx = event.clientX - drag.startX
    const dy = event.clientY - drag.startY

    if (drag.axis === 'undecided') {
      if (Math.abs(dx) < AXIS_THRESHOLD && Math.abs(dy) < AXIS_THRESHOLD) return
      // Only a gesture going down moves the sheet: a horizontal one scrolls the history.
      drag.axis = dy > 0 && Math.abs(dy) > Math.abs(dx) ? 'vertical' : 'other'
      if (drag.axis === 'vertical') event.currentTarget.setPointerCapture(event.pointerId)
    }

    if (drag.axis !== 'vertical') return
    draggedRef.current = true
    drag.offset = Math.max(0, dy)
    setOffset(drag.offset, false)
  }

  const handlePointerEnd = (event: PointerEvent<HTMLDivElement>) => {
    const drag = dragRef.current
    if (drag === null || drag.pointerId !== event.pointerId) return
    dragRef.current = null
    if (drag.axis !== 'vertical') return

    const height = panelRef.current?.offsetHeight ?? 1
    const speed = drag.offset / Math.max(1, event.timeStamp - drag.startTime)
    const shouldClose =
      event.type === 'pointerup' && (drag.offset > height * CLOSE_DISTANCE_RATIO || speed > CLOSE_SPEED)

    if (shouldClose) requestClose() // The closing animation starts from the current offset.
    else setOffset(0, true) // Back in place.
  }

  return (
    <div
      className={`bottom-sheet bottom-sheet--${phase}`}
      onKeyDown={handleKeyDown}
    >
      <div className="bottom-sheet__backdrop" aria-hidden="true" onClick={requestClose} />

      <div
        ref={panelRef}
        id={id}
        className="bottom-sheet__panel"
        role="dialog"
        aria-modal="true"
        aria-labelledby={labelledBy}
        onAnimationEnd={handleAnimationEnd}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerEnd}
        onPointerCancel={handlePointerEnd}
        onClickCapture={(event) => {
          if (!draggedRef.current) return
          draggedRef.current = false
          event.preventDefault()
          event.stopPropagation()
        }}
      >
        {/* The handle shows that the sheet can be swiped down; a tap on it closes it. */}
        <button type="button" className="bottom-sheet__handle" aria-label={t('close')} onClick={requestClose}>
          <span className="bottom-sheet__handle-bar" aria-hidden="true" />
        </button>

        <div className="bottom-sheet__content">{children}</div>
      </div>
    </div>
  )
}
