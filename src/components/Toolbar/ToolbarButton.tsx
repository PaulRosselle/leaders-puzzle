import type { Ref } from 'react'
import { useTranslation } from 'react-i18next'
import type { ToolbarItem } from '../../data/ToolbarItems'
import { ToolbarIcon } from './ToolbarIcon'

type ToolbarButtonProps = {
  item: ToolbarItem
  disabled?: boolean
  /** Nothing happens when undefined (the button is not wired yet). */
  onClick?: () => void
  buttonRef?: Ref<HTMLButtonElement>
  /** For a button that opens a dialog (the "more" sheet). */
  popup?: { expanded: boolean; controls: string }
}

export function ToolbarButton({ item, disabled = false, onClick, buttonRef, popup }: ToolbarButtonProps) {
  const { t } = useTranslation('toolbar')
  const label = t(`items.${item.id}`)
  const tooltip = t(`tooltips.${item.id}`)

  return (
    <button
      ref={buttonRef}
      type="button"
      className={`toolbar__button toolbar__button--${item.visibleOn}${item.highlighted ? ' toolbar__button--highlighted' : ''}`}
      aria-label={label}
      title={tooltip}
      aria-haspopup={popup ? 'dialog' : undefined}
      aria-expanded={popup ? popup.expanded : undefined}
      aria-controls={popup?.expanded ? popup.controls : undefined}
      disabled={disabled}
      onClick={onClick}
    >
      <ToolbarIcon icon={item.icon} />
      {/* Displayed only when there is enough room (see Toolbar.css). */}
      <span className="toolbar__label" aria-hidden="true">{label}</span>
    </button>
  )
}