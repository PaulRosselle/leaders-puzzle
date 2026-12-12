/**
 * What a tooltip says: a text, or a main line and secondary ones (e.g. the
 * action of an entry of the history, then "Go back to the state after it").
 * Several secondary lines: one per item of the array.
 */
export type TooltipContent = string | { title: string; hint?: string | readonly string[] }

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

/** Props to spread on the element that shows the tooltip. */
export type TooltipTriggerProps<T extends HTMLElement> = {
  ref: (element: T | null) => void
  'aria-describedby'?: string
}
