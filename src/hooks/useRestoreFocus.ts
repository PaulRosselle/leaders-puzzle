import { useEffect, useRef } from 'react'

/** Gives the focus back to the element that had it before the modal opened. */
export function useRestoreFocus() {
  // Read at the first render, before anything inside the modal takes the focus.
  const openerRef = useRef<Element | null>(document.activeElement)

  useEffect(() => {
    const opener = openerRef.current
    return () => {
      if (opener instanceof HTMLElement) opener.focus()
    }
  }, [])
}