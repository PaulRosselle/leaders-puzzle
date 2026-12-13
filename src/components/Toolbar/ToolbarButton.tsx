import type { Ref } from 'react'
import { useTranslation } from 'react-i18next'
import { hasShortcut, type ToolbarItem } from '../../data/ToolbarItems'
import { useMediaQuery } from '../../hooks/useMediaQuery'
import { Button } from '../Button/Button'

/**
 * The tooltip goes past the edge of the bar (padding + hairline, ~5px): moved
 * away from the button so that its arrow does not cross the hairline.
 */
const TOOLTIP_OFFSET = 4

/** Counter displayed on a button (e.g. "2/63" on the puzzles). */
export type ToolbarBadge = {
  /** Displayed text, short. */
  text: string
  /** Read by screen readers after the name of the button. */
  label: string
  /** Says what the counter counts, under the tooltip of the button. */
  hint?: string
}

type ToolbarButtonProps = {
  item: ToolbarItem
  disabled?: boolean
  /** Nothing happens when undefined (the button is not wired yet). */
  onClick?: () => void
  buttonRef?: Ref<HTMLButtonElement>
  /** For a button that opens a dialog (the "more" sheet). */
  popup?: { expanded: boolean; controls: string }
  badge?: ToolbarBadge
}

export function ToolbarButton({ item, disabled = false, onClick, buttonRef, popup, badge }: ToolbarButtonProps) {
  const { t } = useTranslation('toolbar')
  const label = t(`items.${item.id}`)
  // Vertical bar on the left in landscape, bar at the bottom in portrait
  // (see GameLayout.css): the tooltip goes towards the board.
  const isPortrait = useMediaQuery('(orientation: portrait)')

  const classes = [
    'toolbar__button',
    `toolbar__button--${item.visibleOn}`,
    item.current ? 'toolbar__button--current' : null,
    badge ? 'toolbar__button--badged' : null,
  ]
    .filter(Boolean)
    .join(' ')

  return (
    <Button
      buttonRef={buttonRef}
      icon={item.icon}
      variant={item.highlighted ? 'primary' : 'ghost'}
      size="lg"
      className={classes}
      aria-label={badge ? `${label}, ${badge.label}` : label}
      aria-current={item.current ? 'page' : undefined}
      tooltip={{
        title: t(`tooltips.${item.id}`),
        hint: badge?.hint,
        shortcut: hasShortcut(item.id) ? t(`shortcuts.${item.id}`) : undefined,
      }}
      tooltipPlacement={isPortrait ? 'top' : 'right'}
      tooltipOffset={TOOLTIP_OFFSET}
      aria-haspopup={popup ? 'dialog' : undefined}
      aria-expanded={popup ? popup.expanded : undefined}
      aria-controls={popup?.expanded ? popup.controls : undefined}
      disabled={disabled}
      onClick={onClick}
      trailing={
        badge && (
          <span className="toolbar__badge" aria-hidden="true">
            {badge.text}
          </span>
        )
      }
    >
      {/* Displayed only when there is enough room (see Toolbar.css). */}
      {label}
    </Button>
  )
}
