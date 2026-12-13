import { useEffect } from 'react'
import { useBackButton } from '../../hooks/useBackButton'
import './EndGameModal.css'

type EndGameSkipLayerProps = {
  onSkip: () => void
}

/** Keys that only start a shortcut (e.g. Ctrl of Ctrl+Z): they do not skip. */
const MODIFIER_KEYS = new Set(['Control', 'Meta', 'Shift', 'Alt', 'AltGraph'])

/**
 * Invisible layer above the board while the final position is shown (beat
 * before the end of game modal). Any tap, click or key shows the modal right
 * away, and never reaches the game: no undo, restart or board action can
 * happen before the player saw the result.
 */
export function EndGameSkipLayer({ onSkip }: EndGameSkipLayerProps) {
  useBackButton(onSkip)

  useEffect(() => {
    // Capture phase on the window: runs before every other key listener of the
    // app (shortcuts listen on the window, bubbling phase), which it stops.
    const handleKeyDown = (event: KeyboardEvent) => {
      if (MODIFIER_KEYS.has(event.key)) return
      event.preventDefault() // Also keeps Ctrl+R from reloading the page.
      event.stopPropagation()
      if (!event.repeat) onSkip()
    }

    window.addEventListener('keydown', handleKeyDown, true)
    return () => window.removeEventListener('keydown', handleKeyDown, true)
  }, [onSkip])

  return (
    <div
      className="end-game-skip"
      aria-hidden="true"
      onClick={(event) => {
        event.stopPropagation()
        onSkip()
      }}
    />
  )
}
