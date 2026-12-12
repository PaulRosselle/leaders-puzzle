import type { CSSProperties, Ref } from 'react'
import { createPortal } from 'react-dom'
import type { TooltipPosition } from '../../data/TooltipTypes'
import './Tooltip.css'

type TooltipBubbleProps = {
  id: string
  hintId: string
  title: string
  /** Secondary lines, in order (may be empty). */
  hints: readonly string[]
  open: boolean
  /** Null while it is measured: rendered, but not visible yet. */
  position: TooltipPosition | null
  bubbleRef: Ref<HTMLDivElement>
}

/**
 * The tooltip itself, in the style of the sort menu (see `--popup-*` in
 * index.css). Rendered in `body`, so that no `overflow` of a list or of a
 * modal cuts it. Always in the page, `hidden` when closed: the trigger can
 * point to it with `aria-describedby` at any time.
 */
export function TooltipBubble({ id, hintId, title, hints, open, position, bubbleRef }: TooltipBubbleProps) {
  const style = position
    ? ({ left: position.x, top: position.y, '--tooltip-arrow': `${position.arrow}px` } as CSSProperties)
    : undefined

  return createPortal(
    <div
      ref={bubbleRef}
      id={id}
      role="tooltip"
      className={`tooltip${position ? '' : ' tooltip--measuring'}`}
      data-side={position?.side}
      style={style}
      hidden={!open}
    >
      <span className="tooltip__title">{title}</span>
      {hints.length > 0 && (
        <span id={hintId} className="tooltip__hints">
          {hints.map((hint, index) => (
            <span key={index} className="tooltip__hint">
              {hint}
            </span>
          ))}
        </span>
      )}
      <span className="tooltip__arrow" aria-hidden="true" />
    </div>,
    document.body,
  )
}
