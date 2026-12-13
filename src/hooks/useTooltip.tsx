import { useEffect, useId, useLayoutEffect, useRef, useState, type MouseEvent, type ReactNode } from 'react'
import { TooltipBubble } from '../components/Tooltip/TooltipBubble'
import { useLongPress } from './useLongPress'
import type {
  TooltipContent,
  TooltipPlacement,
  TooltipPosition,
  TooltipTriggerProps,
} from '../data/TooltipTypes'

/** Hovering this long (mouse) opens the tooltip. */
const SHOW_DELAY = 400
/** A tooltip closed less than this ago: the next one opens at once (moving along a bar). */
const WARM_DELAY = 300
/** Opened by a long press: stays this long after the finger is lifted (or until the next press). */
const TOUCH_HIDE_DELAY = 3000
/** Between the trigger and the tooltip: the arrow (~7px) and a little air. */
const GAP = 10
/** Kept from the edges of the screen. */
const VIEWPORT_MARGIN = 8
/** The arrow stays out of the rounded corners. */
const ARROW_INSET = 16

const OPPOSITE: Record<TooltipPlacement, TooltipPlacement> = {
  top: 'bottom',
  bottom: 'top',
  left: 'right',
  right: 'left',
}

const NO_HINTS: readonly string[] = []

/** How the tooltip was opened: mouse or keyboard (`pointer`), or long press (`touch`). */
type OpenMode = 'pointer' | 'touch'

let lastHiddenAt = Number.NEGATIVE_INFINITY

type UseTooltipOptions = {
  /** Preferred side; the opposite one when there is no room. Default: top. */
  placement?: TooltipPlacement
  /**
   * Extra distance from the trigger, in px (default 0), e.g. to clear the
   * edge of the bar the trigger is in.
   */
  offset?: number
  /**
   * Accessible name of the trigger. When the tooltip only repeats it, it is
   * not given again as a description (only its secondary line, if any).
   */
  accessibleName?: string
}

type UseTooltipResult<T extends HTMLElement> = {
  triggerProps: TooltipTriggerProps<T>
  /** To render anywhere in the component (it goes to `body`). */
  tooltip: ReactNode
}

/**
 * Tooltip of an element, in the style of the app (replaces `title`).
 *
 * - Mouse: opens after a short hover; closes when the pointer leaves or presses.
 * - Keyboard: opens with the focus ring (`:focus-visible`), closes on blur.
 *   Escape closes it, and only it (a modal stays open).
 * - Touch: opens with a long press (see useLongPress, finger and stylus only:
 *   a right click keeps the menu of the browser). It stays once the finger is
 *   lifted, until the next press anywhere (or a few seconds). The click that
 *   ends the long press is ignored: it never triggers the action. Without the
 *   keyboard shortcut, which is of no use there.
 *
 * The listeners of the mouse and of the keyboard are native: they also work
 * on a disabled button.
 */
export function useTooltip<T extends HTMLElement>(
  content: TooltipContent | undefined,
  { placement = 'top', offset = 0, accessibleName }: UseTooltipOptions = {},
): UseTooltipResult<T> {
  const title = typeof content === 'string' ? content : content?.title
  const hint = typeof content === 'string' ? undefined : content?.hint
  const shortcut = typeof content === 'string' ? undefined : content?.shortcut
  const hints = hint === undefined ? NO_HINTS : typeof hint === 'string' ? [hint] : hint
  // A stable key for the effect that places it (a new array at each render).
  const hintsKey = hints.join('\n')
  const enabled = Boolean(title)

  const id = useId()
  const hintId = `${id}-hint`
  const [trigger, setTrigger] = useState<T | null>(null)
  const [open, setOpen] = useState(false)
  const [mode, setMode] = useState<OpenMode>('pointer')
  const [position, setPosition] = useState<TooltipPosition | null>(null)
  const bubbleRef = useRef<HTMLDivElement>(null)
  const openRef = useRef(false)

  // On a touch screen the finger is under the trigger: above it rather than
  // under it, when there is room.
  const side = mode === 'touch' && placement === 'bottom' ? 'top' : placement
  // The shortcut after the main line, as the user reads it: "Undo (Ctrl+Z)".
  const displayedTitle = title && shortcut && mode === 'pointer' ? `${title} (${shortcut})` : title

  // Long press (touch): useLongPress keeps the latest callback in a ref.
  const { handlers: longPressHandlers, consumeLongPress } = useLongPress(
    enabled
      ? () => {
          openRef.current = true
          setMode('touch')
          setPosition(null) // Measured again: the trigger may have moved.
          setOpen(true)
        }
      : undefined,
    { touchOnly: true },
  )

  // The click that ends a long press is not a real click: stopped before it
  // reaches the trigger (and its `onClick`). A click from the keyboard
  // (`detail` 0) is always a real one.
  const handleClickCapture = (event: MouseEvent<HTMLElement>) => {
    if (!consumeLongPress() || event.detail === 0) return
    event.preventDefault()
    event.stopPropagation()
  }

  // Opening / closing.
  useEffect(() => {
    if (!trigger || !enabled) return

    let timer: number | undefined
    // After a press, no tooltip until the pointer leaves: it would cover
    // what the click opened.
    let pressed = false

    const show = () => {
      window.clearTimeout(timer)
      openRef.current = true
      setMode('pointer')
      setPosition(null) // Measured again: the trigger may have moved.
      setOpen(true)
    }
    const hide = () => {
      window.clearTimeout(timer)
      if (openRef.current) lastHiddenAt = performance.now()
      openRef.current = false
      setOpen(false)
      setMode('pointer')
    }

    const handlePointerEnter = (event: PointerEvent) => {
      if (event.pointerType !== 'mouse' || pressed) return
      const warm = performance.now() - lastHiddenAt < WARM_DELAY
      window.clearTimeout(timer)
      timer = window.setTimeout(show, warm ? 0 : SHOW_DELAY)
    }
    const handlePointerLeave = (event: PointerEvent) => {
      pressed = false
      // A finger leaves the trigger when it is lifted: a tooltip opened by a
      // long press stays (closed by the next press, see below).
      if (event.pointerType !== 'mouse') return
      // Still focused with the keyboard: stays open.
      if (!trigger.matches(':focus-visible')) hide()
    }
    const handlePointerDown = () => {
      pressed = true
      hide()
    }
    const handleFocus = () => {
      if (trigger.matches(':focus-visible')) show()
    }

    trigger.addEventListener('pointerenter', handlePointerEnter)
    trigger.addEventListener('pointerleave', handlePointerLeave)
    trigger.addEventListener('pointerdown', handlePointerDown)
    trigger.addEventListener('focus', handleFocus)
    trigger.addEventListener('blur', hide)
    return () => {
      trigger.removeEventListener('pointerenter', handlePointerEnter)
      trigger.removeEventListener('pointerleave', handlePointerLeave)
      trigger.removeEventListener('pointerdown', handlePointerDown)
      trigger.removeEventListener('focus', handleFocus)
      trigger.removeEventListener('blur', hide)
      hide()
    }
  }, [trigger, enabled])

  // While open: Escape closes it (before the modals see the key); a scroll or
  // a resize closes it rather than leaving it away from its trigger. Opened
  // by a long press: the next press anywhere closes it, or a delay.
  useEffect(() => {
    if (!open) return

    const close = () => {
      lastHiddenAt = performance.now()
      openRef.current = false
      setOpen(false)
      setMode('pointer')
    }
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return
      event.preventDefault()
      event.stopPropagation()
      close()
    }

    window.addEventListener('keydown', handleKeyDown, true)
    window.addEventListener('scroll', close, true)
    window.addEventListener('resize', close)

    const touch = mode === 'touch'
    const timer = touch ? window.setTimeout(close, TOUCH_HIDE_DELAY) : undefined
    if (touch) document.addEventListener('pointerdown', close, true)

    return () => {
      window.removeEventListener('keydown', handleKeyDown, true)
      window.removeEventListener('scroll', close, true)
      window.removeEventListener('resize', close)
      window.clearTimeout(timer)
      document.removeEventListener('pointerdown', close, true)
    }
  }, [open, mode])

  // Placed after its first (hidden) render, before it is painted.
  useLayoutEffect(() => {
    if (!open || !trigger || !bubbleRef.current) return
    setPosition(computePosition(untransformedRect(trigger), bubbleRef.current, side, GAP + offset))
  }, [open, trigger, side, offset, displayedTitle, hintsKey])

  // Described only by what the name does not already say (the shortcut is
  // not in the name).
  const describedBy = !enabled
    ? undefined
    : title === accessibleName && !shortcut
      ? hints.length > 0
        ? hintId
        : undefined
      : id

  return {
    triggerProps: {
      ref: setTrigger,
      'aria-describedby': describedBy,
      ...longPressHandlers,
      onClickCapture: handleClickCapture,
      'data-tooltip-trigger': true,
    },
    tooltip: enabled ? (
      <TooltipBubble
        id={id}
        hintId={hintId}
        title={displayedTitle!}
        hints={hints}
        open={open && trigger !== null}
        position={position}
        bubbleRef={bubbleRef}
      />
    ) : null,
  }
}

/**
 * Box of the trigger without its own transform. A long press opens the
 * tooltip while the button is still pressed (`:active`, `scale(0.96)`, see
 * Button.css): measured as is, the tooltip would be closer to the trigger by
 * the shrinking (~4px for a wide button of the toolbar), and stay there once
 * the finger is lifted. A scale around the center (the default origin) keeps
 * the center: only the size is given back.
 */
function untransformedRect(element: HTMLElement): DOMRect {
  const rect = element.getBoundingClientRect()
  const { transform } = getComputedStyle(element)
  if (transform === 'none') return rect

  const { a: scaleX, d: scaleY } = new DOMMatrixReadOnly(transform)
  if (scaleX === 0 || scaleY === 0) return rect

  const width = rect.width / scaleX
  const height = rect.height / scaleY
  return new DOMRect(rect.left + (rect.width - width) / 2, rect.top + (rect.height - height) / 2, width, height)
}

function computePosition(anchor: DOMRect, bubble: HTMLElement, placement: TooltipPlacement, gap: number): TooltipPosition {
  const width = bubble.offsetWidth
  const height = bubble.offsetHeight
  const viewportWidth = document.documentElement.clientWidth
  const viewportHeight = document.documentElement.clientHeight

  const fits: Record<TooltipPlacement, boolean> = {
    top: anchor.top - gap - height >= VIEWPORT_MARGIN,
    bottom: anchor.bottom + gap + height <= viewportHeight - VIEWPORT_MARGIN,
    left: anchor.left - gap - width >= VIEWPORT_MARGIN,
    right: anchor.right + gap + width <= viewportWidth - VIEWPORT_MARGIN,
  }
  const side = fits[placement] || !fits[OPPOSITE[placement]] ? placement : OPPOSITE[placement]

  if (side === 'top' || side === 'bottom') {
    const center = anchor.left + anchor.width / 2
    const x = clamp(center - width / 2, VIEWPORT_MARGIN, viewportWidth - VIEWPORT_MARGIN - width)
    const y = side === 'top' ? anchor.top - gap - height : anchor.bottom + gap
    return { side, x, y, arrow: clampArrow(center - x, width) }
  }

  const center = anchor.top + anchor.height / 2
  const y = clamp(center - height / 2, VIEWPORT_MARGIN, viewportHeight - VIEWPORT_MARGIN - height)
  const x = side === 'left' ? anchor.left - gap - width : anchor.right + gap
  return { side, x, y, arrow: clampArrow(center - y, height) }
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), Math.max(min, max))
}

/** Along an edge of `length`, out of its rounded corners. */
function clampArrow(value: number, length: number): number {
  const inset = Math.min(ARROW_INSET, length / 2)
  return clamp(value, inset, length - inset)
}
