import { useEffect } from 'react'

/**
 * Calls `restart` when the user presses Ctrl+R (or Cmd+R on macOS),
 * but only if `canRestart` is true.
 */
export function useRestartShortcut(canRestart: boolean, restart: () => void) {
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      // `event.key` depends on the keyboard layout, so it also works on AZERTY.
      const isRestartShortcut =
        (event.ctrlKey || event.metaKey) && !event.shiftKey && !event.altKey && event.key.toLowerCase() === 'r'

      // Ignore auto-repeat so that holding the keys down restarts only once.
      if (!isRestartShortcut || event.repeat) {
        return
      }

      // Prevent the browser from reloading the page.
      event.preventDefault()

      if (canRestart) {
        restart()
      }
    }

    window.addEventListener('keydown', handleKeyDown)

    // Cleanup: the listener is removed (and re-added with fresh values) when
    // `canRestart` or `restart` change, or when the component unmounts.
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [canRestart, restart])
}