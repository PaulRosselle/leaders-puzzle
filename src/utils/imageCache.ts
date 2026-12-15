/**
 * Images downloaded and decoded once, then kept for the whole session: a
 * reference to each one makes the browser less likely to drop its decoded
 * pixels. Never emptied: only the images of the games played are requested
 * (see useGameAssets, useEndGameAssets), plus the small ones shared by every game.
 *
 * Files come from the service worker cache once it is installed (see
 * pwa.config.ts): what costs time here is decoding, not the network.
 */

type Entry = {
  readonly image: HTMLImageElement
  /** true once decoded, false if it failed (the entry is then removed). */
  readonly ready: Promise<boolean>
  decoded: boolean
}

const cache = new Map<string, Entry>()

/**
 * `decode()` can reject although the image did load (some browsers, SVG in
 * particular): an image with pixels is usable, it will be decoded when drawn.
 */
function hasLoaded(image: HTMLImageElement): boolean {
  return image.complete && image.naturalWidth > 0
}

function createEntry(url: string, priority: 'auto' | 'low'): Entry {
  const image = new Image()
  image.decoding = 'async'
  if (priority === 'low') image.setAttribute('fetchpriority', 'low')
  image.src = url

  const entry: Entry = {
    image,
    decoded: false,
    ready: image.decode().then(
      () => true,
      () => hasLoaded(image),
    ).then((ok) => {
      if (ok) entry.decoded = true
      else cache.delete(url)
      return ok
    }),
  }
  return entry
}

/**
 * Downloads and decodes `url`, once. The promise never rejects: false if the
 * image could not be loaded (it can then be requested again later).
 *
 * `low`: not needed right away, does not slow down what the page is loading.
 */
export function requestImage(url: string, priority: 'auto' | 'low' = 'auto'): Promise<boolean> {
  let entry = cache.get(url)
  if (entry === undefined) {
    entry = createEntry(url, priority)
    cache.set(url, entry)
  }
  return entry.ready
}

/**
 * The decoded image itself, for a canvas (see HistoryImage): shares the
 * session cache, so pieces already shown on the board are not loaded again.
 * Rejects if the image could not be loaded (it can be requested again later).
 */
export async function loadImageElement(url: string): Promise<HTMLImageElement> {
  const ok = await requestImage(url)
  const entry = cache.get(url)
  if (!ok || entry === undefined) throw new Error(`Unable to load ${url}`)
  return entry.image
}

/** The image is downloaded and decoded: an `<img>` showing it appears at once. */
export function isImageReady(url: string): boolean {
  return cache.get(url)?.decoded === true
}
