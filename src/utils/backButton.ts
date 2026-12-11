/**
 * Back button (Android, browser) for the overlays (modals, bottom sheet):
 * it closes the overlay on top instead of leaving the page.
 *
 * While at least one overlay is open, ONE extra entry is kept in the history
 * of the browser (same URL). The back button removes it (`popstate`): the
 * overlay on top is closed, and the entry is added again if another overlay
 * is still open. When the last overlay is closed by other means (button,
 * Escape...), the entry is removed with `history.back()`.
 *
 * The changes are applied a bit later (`setTimeout`): when an overlay is
 * replaced by another one in the same render (the bottom sheet closed by
 * opening a modal), the entry is simply kept.
 */

type Handler = { onBack: () => void }

const stack: Handler[] = []
/** Our entry is the current entry of the history. */
let hasEntry = false
/** A `history.back()` of ours is on its way, with the URL to keep. */
let pendingBack: { url: string } | null = null
let scheduled = false

function schedule(): void {
  if (scheduled) return
  scheduled = true
  setTimeout(sync, 0)
}

function sync(): void {
  scheduled = false
  if (pendingBack !== null) return // Synchronized again once it is done (popstate).

  if (stack.length > 0 && !hasEntry) {
    history.pushState(history.state, '')
    hasEntry = true
  } else if (stack.length === 0 && hasEntry) {
    hasEntry = false
    pendingBack = { url: location.href }
    history.back()
  }
}

if (typeof window !== 'undefined') {
  window.addEventListener('popstate', () => {
    if (pendingBack !== null) {
      // Our own back. The URL may have changed meanwhile (a puzzle chosen in a
      // modal replaces the URL): the latest one is kept, so that the previous
      // puzzle is not loaded again (the hashchange that follows reads it).
      if (location.href !== pendingBack.url) history.replaceState(history.state, '', pendingBack.url)
      pendingBack = null
      schedule() // An overlay may have been opened meanwhile.
      return
    }

    if (!hasEntry) return // Not ours: the normal navigation goes on.

    hasEntry = false
    stack[stack.length - 1]?.onBack()
    schedule() // Added again if an overlay is still open.
  })
}

/** Called by the back button while the overlay is on top. Returns the unregister function. */
export function registerBackHandler(onBack: () => void): () => void {
  const handler: Handler = { onBack }
  stack.push(handler)
  schedule()

  return () => {
    const index = stack.indexOf(handler)
    if (index !== -1) stack.splice(index, 1)
    schedule()
  }
}
