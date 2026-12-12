import { useMemo, type ComponentPropsWithoutRef, type ReactNode, type Ref } from 'react'
import { useTooltip } from '../../hooks/useTooltip'
import { mergeRefs } from '../../utils/mergeRefs'
import { Icon } from '../Icon/Icon'
import type { TooltipContent, TooltipPlacement } from '../../data/TooltipTypes'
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

type ButtonProps = Omit<ComponentPropsWithoutRef<'button'>, 'children' | 'title'> & {
  icon?: string
  /** Visible label. Without it, the button is a square icon button. */
  children?: ReactNode
  /** After the label, and displayed even when a component hides the label (e.g. a counter). */
  trailing?: ReactNode
  variant?: ButtonVariant
  size?: ButtonSize
  buttonRef?: Ref<HTMLButtonElement>
  /** Shown on hover and keyboard focus (see `useTooltip`). Replaces `title`. */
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
  const ref = useMemo(() => mergeRefs(buttonRef, triggerProps.ref), [buttonRef, triggerProps.ref])
  const describedBy = [rest['aria-describedby'], triggerProps['aria-describedby']].filter(Boolean).join(' ') || undefined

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
      <button ref={ref} type={type} className={classes} {...rest} aria-describedby={describedBy}>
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
