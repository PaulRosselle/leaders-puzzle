import { useCallback, useState } from 'react'

export type ToastMessage = {
  /** Changes at every call: the same text shown twice restarts its timer. */
  id: number
  text: string
}

/** Short message shown by the Toast component, which hides it by itself. */
export function useToast() {
  const [toast, setToast] = useState<ToastMessage | null>(null)

  const showToast = useCallback((text: string) => {
    setToast((previous) => ({ id: (previous?.id ?? 0) + 1, text }))
  }, [])

  const hideToast = useCallback(() => setToast(null), [])

  return { toast, showToast, hideToast }
}
