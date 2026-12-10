import type { KeyboardEvent } from 'react'

const FOCUSABLE = 'button, textarea, input, select, a[href], [tabindex]'

/** Elements reachable with the Tab key (a `tabindex="-1"` one is not). */
export function getTabbableElements(container: HTMLElement | null): HTMLElement[] {
  return Array.from(container?.querySelectorAll<HTMLElement>(FOCUSABLE) ?? []).filter(
    (element) => element.tabIndex >= 0 && !element.hasAttribute('disabled') && element.checkVisibility(),
  )
}

/** Keeps the Tab key inside `container`. To call from a keydown handler. */
export function trapTab(event: KeyboardEvent, container: HTMLElement | null) {
  if (event.key !== 'Tab') return

  const tabbable = getTabbableElements(container)
  if (tabbable.length === 0) {
    // Nothing to reach: the focus stays where it is rather than leaving the modal.
    event.preventDefault()
    return
  }

  const first = tabbable[0]
  const last = tabbable[tabbable.length - 1]
  const active = document.activeElement
  // Focus on the container itself (or outside of it): Tab must enter the modal.
  const isOutside = !container?.contains(active) || active === container

  if (event.shiftKey && (active === first || isOutside)) {
    event.preventDefault()
    last.focus()
  } else if (!event.shiftKey && (active === last || isOutside)) {
    event.preventDefault()
    first.focus()
  }
}