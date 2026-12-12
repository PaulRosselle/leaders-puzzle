/**
 * Golden disc with a check, in a corner of the card of a puzzle won. The check
 * is drawn here, thick, for this size: the 24px icon of the app becomes a
 * hairline once shrunk to the disc. Its color is the background of the page
 * (see `.puzzle-card__badge`), like the edge of the disc: a check cut out of it.
 */
export function CompletedBadge() {
  return (
    <span className="puzzle-card__badge" aria-hidden="true">
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round">
        <path d="M5 12.5l4.5 4.5L19 7.5" />
      </svg>
    </span>
  )
}