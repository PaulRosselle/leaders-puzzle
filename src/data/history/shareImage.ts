/**
 * The two ways for the image to leave the app, each with its own button
 * (explicit for the player). Both must be called right in the click handler,
 * with an image already generated: Safari refuses to share or to copy once
 * some time has passed since the click.
 */

export type CopyOutcome = 'copied' | 'downloaded'
export type ShareOutcome = 'shared' | 'cancelled' | 'failed'

type ShareContent = {
  title: string
  /** Text sent with the image. */
  text?: string
}

/** The browser can share files (Web Share API level 2). */
export function canShareFiles(): boolean {
  try {
    const probe = new File([new Blob()], 'probe.png', { type: 'image/png' })
    return typeof navigator.canShare === 'function' && navigator.canShare({ files: [probe] })
  } catch {
    return false
  }
}

function download(blob: Blob, fileName: string): void {
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = fileName
  document.body.append(link)
  link.click()
  link.remove()
  // Some browsers read the URL after the click: it is released a bit later.
  setTimeout(() => URL.revokeObjectURL(url), 10_000)
}

/**
 * Copies the image itself (not a file) to the clipboard, so that it can be
 * pasted in a conversation. Downloaded instead when the copy is impossible
 * (old browser, permission refused).
 */
export async function copyImage(blob: Blob, fileName: string): Promise<CopyOutcome> {
  try {
    await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })])
    return 'copied'
  } catch {
    download(blob, fileName)
    return 'downloaded'
  }
}

/** Opens the share sheet of the system (only if `canShareFiles()`). */
export async function shareImage(blob: Blob, fileName: string, content: ShareContent): Promise<ShareOutcome> {
  const file = new File([blob], fileName, { type: 'image/png' })
  const data: ShareData = { files: [file], title: content.title, text: content.text }

  try {
    await navigator.share(data)
    return 'shared'
  } catch (error) {
    // Closed by the player: nothing else to do.
    if (error instanceof DOMException && error.name === 'AbortError') return 'cancelled'
    return 'failed'
  }
}
