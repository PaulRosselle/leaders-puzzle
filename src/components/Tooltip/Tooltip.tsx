import type { ReactNode } from 'react'
import { useTooltip } from '../../hooks/useTooltip'
import type { TooltipContent, TooltipPlacement, TooltipTriggerProps } from '../../data/TooltipTypes'

type TooltipProps<T extends HTMLElement> = {
  content: TooltipContent | undefined
  placement?: TooltipPlacement
  /** Extra distance from the trigger, in px (see `useTooltip`). */
  offset?: number
  /** See `useTooltip`: avoids saying the name twice to screen readers. */
  accessibleName?: string
  /** Renders the trigger, with the props to spread on it. */
  children: (triggerProps: TooltipTriggerProps<T>) => ReactNode
}

/**
 * Tooltip of an element rendered in a list (where a hook cannot be called
 * per item). Buttons of the app have it built in: `Button`'s `tooltip` prop.
 *
 *   <Tooltip content={...}>{(props) => <button {...props}>...</button>}</Tooltip>
 */
export function Tooltip<T extends HTMLElement = HTMLButtonElement>({
  content,
  placement,
  offset,
  accessibleName,
  children,
}: TooltipProps<T>) {
  const { triggerProps, tooltip } = useTooltip<T>(content, { placement, offset, accessibleName })
  return (
    <>
      {children(triggerProps)}
      {tooltip}
    </>
  )
}
