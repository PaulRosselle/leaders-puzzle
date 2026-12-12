import './CompletedBadge.css'

type CompletedBadgeProps = {
  /** Places and sizes the disc (the disc and its check are drawn here). */
  className?: string
  /**
   * Said by screen readers. Without it the badge is decorative (the state is
   * then said elsewhere, e.g. in a label). Never a tooltip of its own: it sits
   * in buttons, whose tooltip says it (see IdentityPanel).
   */
  label?: string
}

/**
 * Golden disc with a check, for a puzzle won. The check is drawn here, thick,
 * for small sizes: the 24px icon of the app becomes a hairline once shrunk.
 */
export function CompletedBadge({ className = '', label }: CompletedBadgeProps) {
  return (
    <span
      className={`completed-badge ${className}`.trim()}
      role={label ? 'img' : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
    >
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M5 12.5l4.5 4.5L19 7.5" />
      </svg>
    </span>
  )
}