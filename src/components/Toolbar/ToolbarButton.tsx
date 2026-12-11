import type { Ref } from 'react'
import { useTranslation } from 'react-i18next'
import type { ToolbarItem } from '../../data/ToolbarItems'
import { Button } from '../Button/Button'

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

  return (
    <Button
      buttonRef={buttonRef}
      icon={item.icon}
      variant={item.highlighted ? 'primary' : 'ghost'}
      size="lg"
      className={`toolbar__button toolbar__button--${item.visibleOn}`}
      aria-label={label}
      title={t(`tooltips.${item.id}`)}
      aria-haspopup={popup ? 'dialog' : undefined}
      aria-expanded={popup ? popup.expanded : undefined}
      aria-controls={popup?.expanded ? popup.controls : undefined}
      disabled={disabled}
      onClick={onClick}
    >
      {/* Displayed only when there is enough room (see Toolbar.css). */}
      {label}
    </Button>
  )
}
