import { useCallback } from 'react'
import { useCurrentPuzzle } from './hooks/useCurrentPuzzle'
import { useRegisterSW } from 'virtual:pwa-register/react'
import { PuzzleScreen } from './components/PuzzleScreen/PuzzleScreen'

/**
 * Chooses the puzzle to play. The screen is remounted (`key`) on every
 * selection, so everything tied to the previous game (game controller, modals,
 * notification, board DOM and its running animations) is reset without a reload.
 */
export default function App() {
  const { rawState, attempt, selectPuzzle } = useCurrentPuzzle()

  // Registers the service worker, here and not in PuzzleScreen: App is never
  // remounted. `immediate: false`: registered on the `load` event, so the
  // precache never competes with the first screen (board, pieces).
  const {
    offlineReady: [offlineReady, setOfflineReady],
  } = useRegisterSW({ immediate: false })
  const offlineReadyShown = useCallback(() => setOfflineReady(false), [setOfflineReady])

  return (
    <PuzzleScreen
      key={attempt}
      rawState={rawState}
      onSelectPuzzle={selectPuzzle}
      offlineReady={offlineReady}
      onOfflineReadyShown={offlineReadyShown}
    />
  )
}