import type { MouseEvent } from 'react'
import type { LongPressHandlers } from '../hooks/useLongPress'

/**
 * What a tooltip says: a text, or a main line and secondary ones (e.g. the
 * action of an entry of the history, then "Go back to the state after it").
 * Several secondary lines: one per item of the array.
 *
 * `shortcut`: keyboard shortcut of the action (e.g. "Ctrl+Z"), after the main
 * line. Not shown when the tooltip was opened by a long press (touch screen).
 */
export type TooltipContent = string | { title: string; hint?: string | readonly string[]; shortcut?: string }

/** Side of the trigger where the tooltip goes, if there is room (else the opposite side). */
export type TooltipPlacement = 'top' | 'bottom' | 'left' | 'right'

/** Computed once the tooltip is measured: where it goes, where its arrow points. */
export type TooltipPosition = {
  side: TooltipPlacement
  x: number
  y: number
  /** Distance from the start of the edge (left, or top) to the tip of the arrow. */
  arrow: number
}

/**
 * Props to spread on the element that shows the tooltip: its ref, its
 * description, and the long press that opens it on a touch screen (with the
 * click that ends it, which is ignored).
 */
export type TooltipTriggerProps<T extends HTMLElement> = LongPressHandlers & {
  ref: (element: T | null) => void
  'aria-describedby'?: string
  onClickCapture: (event: MouseEvent<HTMLElement>) => void
  /** Styles of a trigger (see Tooltip.css): no text selection, no iOS callout. */
  'data-tooltip-trigger': true
}
