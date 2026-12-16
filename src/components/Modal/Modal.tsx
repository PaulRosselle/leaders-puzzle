import { useEffect, useRef } from 'react'
import type { KeyboardEvent, ReactNode, RefObject } from 'react'
import './Modal.css'
import { useRestoreFocus } from '../../hooks/useRestoreFocus'
import { useBackButton } from '../../hooks/useBackButton'
import { getTabbableElements, trapTab } from '../../utils/focusTrap'

type ModalProps = {
  /** Id of the element that gives its title to the dialog. */
  labelledBy: string
  onClose: () => void
  /** Element focused on opening (default: first focusable element of the modal). */
  initialFocusRef?: RefObject<HTMLElement | null>
  /** Added to the panel, to style it (the width comes from `--modal-width`). */
  panelClassName?: string
  /**
   * Takes the whole screen on a phone (narrow screen, or a phone held
   * sideways); stays a centered panel on larger screens. See `.modal--fullscreen`.
   */
  fullscreen?: boolean
  children: ReactNode
}

/**
 * Shell shared by the modals: dark background, dialog panel, Escape / click
 * outside / back button to close, focus kept inside, focus given back to the opener.
 */
export function Modal({ labelledBy, onClose, initialFocusRef, panelClassName = '', fullscreen = false, children }: ModalProps) {
  const panelRef = useRef<HTMLDivElement>(null)
  // Whether the current press started on the dark background (see onClick).
  const pressedOnBackdropRef = useRef(false)
  useRestoreFocus()
  useBackButton(onClose)

  useEffect(() => {
    const initialFocus = initialFocusRef?.current ?? getTabbableElements(panelRef.current)[0]
    initialFocus?.focus()
    // eslint-disable-next-line react-hooks/exhaustive-deps -- on mount only
  }, [])

  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    // The shortcuts of the game (Ctrl+Z...) must not act while a modal is open.
    event.stopPropagation()

    if (event.key === 'Escape') {
      onClose()
      return
    }

    trapTab(event, panelRef.current)
  }

  return (
    <div
      className={fullscreen ? 'modal modal--fullscreen' : 'modal'}
      // Click on the dark background only (not on the panel). The press must
      // also start there: a text selection dragged out of the panel does not
      // close it. Pointer events and click rather than mousedown: on iPadOS,
      // the mouse events of a stylus tap are not sent (see utils/stylusTap).
      onPointerDown={(event) => {
        pressedOnBackdropRef.current = event.target === event.currentTarget
      }}
      onClick={(event) => {
        const pressedOnBackdrop = pressedOnBackdropRef.current
        pressedOnBackdropRef.current = false
        if (pressedOnBackdrop && event.target === event.currentTarget) onClose()
      }}
      onKeyDown={handleKeyDown}
    >
      <div
        ref={panelRef}
        className={`modal__panel ${panelClassName}`}
        role="dialog"
        aria-modal="true"
        aria-labelledby={labelledBy}
      >
        {children}
      </div>
    </div>
  )
}