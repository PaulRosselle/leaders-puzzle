import { useEffect, useLayoutEffect, useRef } from 'react'
import { registerBackHandler } from '../utils/backButton'

/**
 * The back button (Android, browser) calls `onBack` instead of leaving the
 * page, as long as the component is mounted (see utils/backButton).
 */
export function useBackButton(onBack: () => void): void {
  const onBackRef = useRef(onBack)

  useLayoutEffect(() => {
    onBackRef.current = onBack
  })

  useEffect(() => registerBackHandler(() => onBackRef.current()), [])
}
