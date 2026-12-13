import { useMemo, type ComponentPropsWithoutRef, type ReactNode, type Ref } from 'react'
import { useTooltip } from '../../hooks/useTooltip'
import { mergeRefs } from '../../utils/mergeRefs'
import { Icon } from '../Icon/Icon'
import type { TooltipContent, TooltipPlacement, TooltipTriggerProps } from '../../data/TooltipTypes'
import './Button.css'

/**
 * - `ghost`: no background, grey icon (toolbar, secondary icons);
 * - `outlined`: thin neutral border, grey icon (navigation, e.g. puzzle arrows);
 * - `secondary`: golden border and text (secondary action of a pair);
 * - `primary`: filled in gold (main action, one per zone).
 */
export type ButtonVariant = 'ghost' | 'outlined' | 'secondary' | 'primary'

/** Height: 36px (`sm`), 40px (`md`), 44px (`lg`, touch target). */
export type ButtonSize = 'sm' | 'md' | 'lg'

/**
 * Event handlers that the button reserves for its tooltip (see `useTooltip`):
 * the long press that opens it on a touch screen (`onPointerDown`,
 * `onPointerMove`, `onPointerUp`, `onPointerCancel`, `onContextMenu`) and the
 * click that ends this press, which is stopped (`onClickCapture`).
 *
 * They are removed from the props of `Button` on purpose. Spread with the
 * other props, a handler given by a caller would silently replace the one of
 * the tooltip (or the reverse, depending on the order of the spreads), and
 * nothing would warn about it. Removed from the type, such a handler fails to
 * compile instead.
 *
 * If a button ever needs one of them, call both handlers in a single one
 * rather than removing it from this list.
 */
type TooltipReservedProps = Exclude<keyof TooltipTriggerProps<HTMLButtonElement>, 'ref' | 'aria-describedby'>

type ButtonProps = Omit<ComponentPropsWithoutRef<'button'>, 'children' | 'title' | TooltipReservedProps> & {
  icon?: string
  /** Visible label. Without it, the button is a square icon button. */
  children?: ReactNode
  /** After the label, and displayed even when a component hides the label (e.g. a counter). */
  trailing?: ReactNode
  variant?: ButtonVariant
  size?: ButtonSize
  buttonRef?: Ref<HTMLButtonElement>
  /** Shown on hover, keyboard focus and long press (see `useTooltip`). Replaces `title`. */
  tooltip?: TooltipContent
  tooltipPlacement?: TooltipPlacement
  /** Extra distance between the button and its tooltip, in px. */
  tooltipOffset?: number
}

export function Button({
  icon,
  children,
  trailing,
  variant = 'ghost',
  size = 'md',
  className,
  buttonRef,
  tooltip,
  tooltipPlacement,
  tooltipOffset,
  type = 'button',
  ...rest
}: ButtonProps) {
  const { triggerProps, tooltip: tooltipElement } = useTooltip<HTMLButtonElement>(tooltip, {
    placement: tooltipPlacement,
    offset: tooltipOffset,
    accessibleName: rest['aria-label'] ?? (typeof children === 'string' ? children : undefined),
  })
  // Ref and description are merged with the ones of the button; the rest (the
  // long press, see `TooltipReservedProps`) is reserved for the tooltip.
  const { ref: triggerRef, 'aria-describedby': triggerDescribedBy, ...tooltipTriggerProps } = triggerProps
  const ref = useMemo(() => mergeRefs(buttonRef, triggerRef), [buttonRef, triggerRef])
  const describedBy = [rest['aria-describedby'], triggerDescribedBy].filter(Boolean).join(' ') || undefined

  const classes = [
    'ui-button',
    `ui-button--${variant}`,
    `ui-button--${size}`,
    children === undefined ? 'ui-button--icon' : null,
    className,
  ]
    .filter(Boolean)
    .join(' ')

  return (
    <>
      <button
        ref={ref}
        type={type}
        className={classes}
        {...rest}
        {...tooltipTriggerProps}
        aria-describedby={describedBy}
      >
        {icon && <Icon icon={icon} />}
        {children !== undefined && <span className="ui-button__label">{children}</span>}
        {trailing}
      </button>
      {tooltipElement}
    </>
  )
}

type IconButtonProps = Omit<ButtonProps, 'children' | 'trailing' | 'icon' | 'aria-label'> & {
  icon: string
  /** Accessible name, and tooltip unless `tooltip` is given. */
  label: string
}

/** Square button with an icon only. */
export function IconButton({ icon, label, tooltip, ...rest }: IconButtonProps) {
  return <Button icon={icon} aria-label={label} tooltip={tooltip ?? label} {...rest} />
}
