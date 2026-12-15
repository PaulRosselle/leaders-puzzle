import { requestImage } from './imageCache'

function whenIdle(callback: () => void): void {
  if (typeof window.requestIdleCallback === 'function') {
    // The timeout makes sure the batches end up loaded, even if the page stays busy.
    window.requestIdleCallback(callback, { timeout: 2000 })
  } else {
    window.setTimeout(callback, 500)
  }
}

/**
 * Downloads and decodes images while the browser is idle, batch after batch:
 * a batch only starts once the previous one is done, so the most useful
 * images (first batches) are never slowed down by the heavy ones (last batches).
 * For images that may be shown later. Images that will be shown go through
 * `requestImage` directly.
 *
 * No exception for Save-Data: the service worker precaches the whole build
 * anyway (see pwa.config.ts), so skipping this would save no data, only the
 * decoding ahead of time.
 */
export function preloadImages(batches: readonly (readonly string[])[]): void {
  const seen = new Set<string>()
  const queue = batches
    .map((batch) => batch.filter((url) => !seen.has(url) && seen.add(url)))
    .filter((batch) => batch.length > 0)

  const next = (): void => {
    const batch = queue.shift()
    if (batch === undefined) return
    whenIdle(() => {
      void Promise.all(batch.map((url) => requestImage(url, 'low'))).then(next)
    })
  }
  next()
}
