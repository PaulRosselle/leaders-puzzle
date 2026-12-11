import { useEffect } from 'react'
import type { ToastMessage } from '../../hooks/useToast'
import './Toast.css'

type ToastProps = {
  toast: ToastMessage | null
  onHidden: () => void
  /** Time on screen (ms). */
  duration?: number
}

/**
 * Short confirmation, hidden by itself: no interaction needed. Always in the
 * page (empty when hidden), so that screen readers announce each message.
 */
export function Toast({ toast, onHidden, duration = 2500 }: ToastProps) {
  useEffect(() => {
    if (toast === null) return
    const timer = setTimeout(onHidden, duration)
    return () => clearTimeout(timer)
  }, [toast, onHidden, duration])

  return (
    <div className="toast-region" role="status" aria-live="polite">
      {toast && (
        <div key={toast.id} className="toast">
          {toast.text}
        </div>
      )}
    </div>
  )
}
