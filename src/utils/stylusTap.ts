/**
 * Quick taps of an Apple Pencil (iPadOS Safari).
 *
 * WebKit does not always turn a short stylus tap into a `click`: the touch
 * events arrive (touchstart, touchend), but the click that should follow is
 * sometimes dropped, most of all when the tap is very quick or when Scribble
 * is on. The pieces, the cells and every button of the app then ignore it.
 *
 * Fix (the FastClick method, for the stylus only): a stylus tap that did not
 * move sends its own `click` at the end of the touch, and the native one is
 * cancelled (`preventDefault` on touchend), so that a tap never counts twice.
 *
 * - Finger, mouse, Android or Windows pens: nothing changes (`touchType` is
 *   only "stylus" on iOS / iPadOS).
 * - A stylus that moves (drag of the bottom sheet, scroll of a list): nothing
 *   changes either, as for a finger.
 * - Text fields and disabled controls are left to the browser (focus,
 *   keyboard, Scribble).
 * - The click is sent with `detail: 1`, like a real one: the hooks that ignore
 *   the click ending a long press (useLongPress, useTooltip) still see it as a
 *   pointer click, not as a click from the keyboard (`detail` 0).
 */

/** Distance (px) the stylus can move before the tap is no longer a tap. */
const MOVE_TOLERANCE = 10

type StylusTouch = Touch & { touchType?: 'direct' | 'stylus' }

type PendingTap = {
  identifier: number
  startX: number
  startY: number
  moved: boolean
}

let installed = false

export function installStylusTapFix(): void {
  if (installed || typeof document === 'undefined') return
  installed = true

  let pending: PendingTap | null = null

  const handleTouchStart = (event: TouchEvent) => {
    // Only the stylus counts: a palm or a finger resting on the screen while
    // writing (very common) neither prevents nor cancels a stylus tap.
    const touch = findStylusTouch(event.changedTouches)
    if (!touch) return

    pending = { identifier: touch.identifier, startX: touch.clientX, startY: touch.clientY, moved: false }
  }

  const handleTouchMove = (event: TouchEvent) => {
    if (pending === null) return
    const touch = findTouch(event.changedTouches, pending.identifier)
    if (!touch) return

    // Scribble: on an area where touchmove is not cancelled, iPadOS may take
    // the gesture for handwriting and swallow the events that follow. Only on
    // the board, which never scrolls: the stylus still scrolls the lists.
    if (event.cancelable && event.target instanceof Element && event.target.closest('.board')) {
      event.preventDefault()
    }

    if (!pending.moved && Math.hypot(touch.clientX - pending.startX, touch.clientY - pending.startY) > MOVE_TOLERANCE) {
      pending.moved = true
    }
  }

  const handleTouchEnd = (event: TouchEvent) => {
    const tap = pending
    if (tap === null) return

    // A palm lifted during the tap: not the end of the stylus touch.
    const touch = findTouch(event.changedTouches, tap.identifier)
    if (!touch) return

    pending = null
    if (tap.moved) return
    if (Math.hypot(touch.clientX - tap.startX, touch.clientY - tap.startY) > MOVE_TOLERANCE) return

    // Like a native click: on the element under the point where the stylus
    // is lifted (the layers with `pointer-events: none` are skipped).
    const hit = document.elementFromPoint(touch.clientX, touch.clientY)
    const target = hit ?? (event.target instanceof Element ? event.target : null)
    if (target === null || !target.isConnected) return
    if (isLeftToBrowser(target)) return

    // No native click after this one (and no double-tap zoom).
    event.preventDefault()

    target.dispatchEvent(
      new MouseEvent('click', {
        bubbles: true,
        cancelable: true,
        composed: true,
        view: window,
        detail: 1,
        button: 0,
        buttons: 0,
        clientX: touch.clientX,
        clientY: touch.clientY,
        screenX: touch.screenX,
        screenY: touch.screenY,
      }),
    )
  }

  const handleTouchCancel = (event: TouchEvent) => {
    if (pending !== null && findTouch(event.changedTouches, pending.identifier)) pending = null
  }

  // Capture: seen before any handler of the page can stop them.
  // touchmove and touchend are not passive: Scribble is held back on the
  // board, and the native click can be cancelled.
  document.addEventListener('touchstart', handleTouchStart, { capture: true, passive: true })
  document.addEventListener('touchmove', handleTouchMove, { capture: true, passive: false })
  document.addEventListener('touchend', handleTouchEnd, { capture: true, passive: false })
  document.addEventListener('touchcancel', handleTouchCancel, { capture: true, passive: true })
}

function findStylusTouch(list: TouchList): Touch | null {
  for (let index = 0; index < list.length; index++) {
    const touch = list[index] as StylusTouch
    if (touch.touchType === 'stylus') return touch
  }
  return null
}

function findTouch(list: TouchList, identifier: number): Touch | null {
  for (let index = 0; index < list.length; index++) {
    const touch = list[index]
    if (touch.identifier === identifier) return touch
  }
  return null
}

/** Text fields (focus, keyboard, Scribble) and disabled controls. */
function isLeftToBrowser(target: Element): boolean {
  if (target.closest('textarea, select, [contenteditable=""], [contenteditable="true"]')) return true

  const input = target.closest('input')
  if (input && !['button', 'submit', 'reset', 'checkbox', 'radio'].includes(input.type)) {
    return true
  }

  const control = target.closest('button, input, fieldset')
  if (control && (control as HTMLButtonElement).disabled) return true
  if (target.closest('fieldset:disabled')) return true

  return false
}
