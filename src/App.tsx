import { useEffect } from 'react'
import { useTranslation } from 'react-i18next'
import { useRegisterSW } from 'virtual:pwa-register/react'
import { PuzzleScreen } from './components/PuzzleScreen/PuzzleScreen'
import { Toast } from './components/Toast/Toast'
import { useCurrentPuzzle } from './hooks/useCurrentPuzzle'
import { useToast } from './hooks/useToast'

/**
 * Chooses the puzzle to play. The screen is remounted (`key`) on every
 * selection, so everything tied to the previous game (game controller, modals,
 * notification, board DOM and its running animations) is reset without a reload.
 * The toast stays here: a message is not cut by a change of puzzle.
 */
export default function App() {
  const { rawState, attempt, selectPuzzle } = useCurrentPuzzle()
  const { toast, showToast, hideToast } = useToast()
  const { t: tPwa } = useTranslation('pwa')

  // Registers the service worker, here and not in PuzzleScreen: App is never
  // remounted. `immediate: false`: registered on the `load` event, so the
  // precache never competes with the first screen (board, pieces).
  const {
    offlineReady: [offlineReady, setOfflineReady],
  } = useRegisterSW({ immediate: false })

  // Only once, the first time the service worker has cached everything.
  useEffect(() => {
    if (!offlineReady) return
    showToast(tPwa('offlineReady'))
    setOfflineReady(false)
  }, [offlineReady, setOfflineReady, showToast, tPwa])

  return (
    <>
      <PuzzleScreen key={attempt} rawState={rawState} onSelectPuzzle={selectPuzzle} showToast={showToast} />
      <Toast toast={toast} onHidden={hideToast} />
    </>
  )
}