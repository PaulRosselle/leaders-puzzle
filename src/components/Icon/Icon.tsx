import type { CSSProperties } from 'react'
import './Icon.css'

type IconProps = {
  /** URL of the SVG (used as a mask, painted with `currentColor`). */
  icon: string
  className?: string
}

/** Monochrome icon. Its size is `--icon-size` (24px by default), its color `currentColor`. */
export function Icon({ icon, className }: IconProps) {
  return (
    <span
      className={className ? `icon ${className}` : 'icon'}
      aria-hidden="true"
      style={{ '--icon-url': `url("${icon}")` } as CSSProperties}
    />
  )
}
