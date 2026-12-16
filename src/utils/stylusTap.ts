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
    // A second finger or stylus on the screen: not a tap.
    if (event.touches.length !== 1) {
      pending = null
      return
    }

    const touch = event.changedTouches[0] as StylusTouch | undefined
    if (!touch || touch.touchType !== 'stylus') {
      pending = null
      return
    }

    pending = { identifier: touch.identifier, startX: touch.clientX, startY: touch.clientY, moved: false }
  }

  const handleTouchMove = (event: TouchEvent) => {
    if (pending === null || pending.moved) return
    const touch = findTouch(event.changedTouches, pending.identifier)
    if (!touch) return

    if (Math.hypot(touch.clientX - pending.startX, touch.clientY - pending.startY) > MOVE_TOLERANCE) {
      pending.moved = true
    }
  }

  const handleTouchEnd = (event: TouchEvent) => {
    const tap = pending
    pending = null
    if (tap === null || tap.moved) return

    const touch = findTouch(event.changedTouches, tap.identifier)
    if (!touch) return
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

  const handleTouchCancel = () => {
    pending = null
  }

  // Capture: seen before any handler of the page can stop them.
  // touchend is not passive, so that the native click can be cancelled.
  document.addEventListener('touchstart', handleTouchStart, { capture: true, passive: true })
  document.addEventListener('touchmove', handleTouchMove, { capture: true, passive: true })
  document.addEventListener('touchend', handleTouchEnd, { capture: true, passive: false })
  document.addEventListener('touchcancel', handleTouchCancel, { capture: true, passive: true })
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
