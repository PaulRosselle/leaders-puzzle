import { useEffect } from 'react'

/**
 * Calls `restart` when the user presses Ctrl+R (or Cmd+R on macOS),
 * but only if `canRestart` is true.
 */
export function useRestartShortcut(canRestart: boolean, restart: () => void) {
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      const isRestartShortcut = (event.ctrlKey || event.metaKey) && !event.shiftKey && !event.altKey && event.key.toLowerCase() === 'r'

      if (!isRestartShortcut) return

      // Keys held down: never reload the page right after a restart.
      if (event.repeat) {
        event.preventDefault()
        return
      }

      // Nothing to restart: the browser reloads the page as usual.
      if (!canRestart) return

      event.preventDefault()
      restart()
    }

    window.addEventListener('keydown', handleKeyDown)

    // Cleanup: the listener is removed (and re-added with fresh values) when
    // `canRestart` or `restart` change, or when the component unmounts.
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [canRestart, restart])
}