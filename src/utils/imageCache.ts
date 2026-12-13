/**
 * Images downloaded and decoded once, then kept for the whole session: a
 * reference to each one makes the browser less likely to drop its decoded
 * pixels. Never emptied: only the images of the games played are requested
 * (see useGameAssets, useEndGameAssets), plus the small ones shared by every game.
 */

type Entry = {
  readonly image: HTMLImageElement
  /** true once decoded, false if it failed (the entry is then removed). */
  readonly ready: Promise<boolean>
  decoded: boolean
}

const cache = new Map<string, Entry>()

/**
 * Downloads and decodes `url`, once. The promise never rejects: false if the
 * image could not be loaded (it can then be requested again later).
 *
 * `low`: not needed right away, does not slow down what the page is loading.
 */
export function requestImage(url: string, priority: 'auto' | 'low' = 'auto'): Promise<boolean> {
  const existing = cache.get(url)
  if (existing !== undefined) return existing.ready

  const image = new Image()
  image.decoding = 'async'
  if (priority === 'low') image.setAttribute('fetchpriority', 'low')
  image.src = url

  const entry: Entry = {
    image,
    decoded: false,
    ready: image.decode().then(
      () => {
        entry.decoded = true
        return true
      },
      () => {
        cache.delete(url)
        return false
      },
    ),
  }
  cache.set(url, entry)
  return entry.ready
}

/** The image is downloaded and decoded: an `<img>` showing it appears at once. */
export function isImageReady(url: string): boolean {
  return cache.get(url)?.decoded === true
}
