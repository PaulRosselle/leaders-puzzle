import { useEffect, useId, useMemo, useRef, useState, type KeyboardEvent } from 'react'
import { useTranslation } from 'react-i18next'
import type { CommunityPuzzleSort, OfficialPuzzleSort } from '../../settings/Settings'
import { useTooltip } from '../../hooks/useTooltip'
import { mergeRefs } from '../../utils/mergeRefs'
import { CompletedBadge } from '../CompletedBadge/CompletedBadge'

type Sort = OfficialPuzzleSort | CommunityPuzzleSort

type SortMenuProps<T extends Sort> = {
  value: T
  options: readonly T[]
  onChange: (value: T) => void
}

/**
 * Sort of the list shown, in the header of the modal: a button that opens a
 * small menu in the style of the app (large rows, current order in gold).
 * Large screen: "[icon] Difficulty v", the current order stays readable;
 * narrow screen: the icon alone, as small as the close button opposite.
 *
 * Keyboard (WAI-ARIA menu button): arrows / Home / End move, Enter or Space
 * choose, Escape and Tab close. Escape does not reach the modal: it closes
 * the menu only.
 */
export function SortMenu<T extends Sort>({ value, options, onChange }: SortMenuProps<T>) {
  const { t } = useTranslation('puzzles')
  // Widened to the union: the typed keys of i18next do not go through a generic.
  const sortLabel = (sort: Sort) => t(`sort.${sort}`)

  const [open, setOpen] = useState(false)
  const rootRef = useRef<HTMLDivElement>(null)
  const buttonRef = useRef<HTMLButtonElement>(null)
  const itemRefs = useRef<(HTMLButtonElement | null)[]>([])
  const menuId = useId()

  const buttonLabel = t('sort.button', { sort: sortLabel(value) })
  const { triggerProps, tooltip } = useTooltip<HTMLButtonElement>(buttonLabel, { accessibleName: buttonLabel })
  const buttonRefs = useMemo(() => mergeRefs(buttonRef, triggerProps.ref), [triggerProps.ref])

  // On opening: the current order gets the focus.
  useEffect(() => {
    if (open) itemRefs.current[Math.max(0, options.indexOf(value))]?.focus()
  }, [open, options, value])

  // A press anywhere else closes the menu.
  useEffect(() => {
    if (!open) return
    const handlePointerDown = (event: PointerEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false)
    }
    document.addEventListener('pointerdown', handlePointerDown)
    return () => document.removeEventListener('pointerdown', handlePointerDown)
  }, [open])

  const close = () => {
    setOpen(false)
    buttonRef.current?.focus()
  }

  const choose = (option: T) => {
    if (option !== value) onChange(option)
    close()
  }

  const handleButtonKeyDown = (event: KeyboardEvent<HTMLButtonElement>) => {
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault()
      setOpen(true)
    }
  }

  const handleMenuKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const items = itemRefs.current.filter((item): item is HTMLButtonElement => item !== null)
    const index = items.indexOf(document.activeElement as HTMLButtonElement)

    switch (event.key) {
      case 'Escape':
        event.preventDefault()
        event.stopPropagation() // The modal stays open.
        close()
        return
      case 'Tab':
        // Back to the button rather than lost: the items leave the page.
        event.preventDefault()
        close()
        return
      case 'ArrowDown':
      case 'ArrowUp': {
        event.preventDefault()
        const step = event.key === 'ArrowDown' ? 1 : -1
        items[(index + step + items.length) % items.length]?.focus()
        return
      }
      case 'Home':
      case 'End':
        event.preventDefault()
        items[event.key === 'Home' ? 0 : items.length - 1]?.focus()
        return
    }
  }

  return (
    <div ref={rootRef} className={`sort-menu${open ? ' sort-menu--open' : ''}`}>
      <button
        ref={buttonRefs}
        type="button"
        className="sort-menu__button"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={open ? menuId : undefined}
        aria-label={buttonLabel}
        aria-describedby={triggerProps['aria-describedby']}
        // The long press of the tooltip (touch screen), and the click that ends it.
        onPointerDown={triggerProps.onPointerDown}
        onPointerMove={triggerProps.onPointerMove}
        onPointerUp={triggerProps.onPointerUp}
        onPointerCancel={triggerProps.onPointerCancel}
        onContextMenu={triggerProps.onContextMenu}
        onClickCapture={triggerProps.onClickCapture}
        data-tooltip-trigger={triggerProps['data-tooltip-trigger']}
        onClick={() => setOpen((wasOpen) => !wasOpen)}
        onKeyDown={handleButtonKeyDown}
      >
        <svg className="sort-menu__icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M4 6h9M4 12h6M4 18h3M17 5v14M14 16l3 3 3-3" />
        </svg>
        <span className="sort-menu__value" aria-hidden="true">
          {sortLabel(value)}
        </span>
        <svg className="sort-menu__chevron" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M6 9l6 6 6-6" />
        </svg>
      </button>
      {tooltip}

      {open && (
        <div id={menuId} className="sort-menu__popup" role="menu" aria-label={t('sort.label')} onKeyDown={handleMenuKeyDown}>
          <p className="sort-menu__title" aria-hidden="true">
            {t('sort.label')}
          </p>
          {options.map((option, index) => {
            const checked = option === value
            return (
              <button
                key={option}
                ref={(element) => {
                  itemRefs.current[index] = element
                }}
                type="button"
                role="menuitemradio"
                aria-checked={checked}
                tabIndex={-1}
                className={`sort-menu__item${checked ? ' sort-menu__item--checked' : ''}`}
                onClick={() => choose(option)}
              >
                <span>{sortLabel(option)}</span>
                {checked && <CompletedBadge className="sort-menu__check" />}
              </button>
            )
          })}
        </div>
      )}
    </div>
  )
}