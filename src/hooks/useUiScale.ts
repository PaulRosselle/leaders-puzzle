import { useLayoutEffect } from 'react'

/*
 * Smallest viewport (in CSS px) for which the bars are designed. Below it,
 * the bars are scaled down (CSS `zoom`, see GameLayout.css) so that they look
 * as they do at this size: zooming in further no longer makes them bigger,
 * and their content never overlaps.
 *
 * Landscape: the info panel needs about 360px of height (identity + history +
 * 2 buttons). 360px = 1080p screen zoomed to 300%.
 * Portrait: the top bar needs about 320px of width (smallest phones).
 */
const MIN_LANDSCAPE_HEIGHT = 360
const MIN_PORTRAIT_WIDTH = 320

function computeUiScale(): number {
  // Layout viewport, in CSS px: it shrinks when the browser zoom increases.
  // (Pinch zoom on mobile only changes the visual viewport: not affected.)
  const width = document.documentElement.clientWidth
  const height = document.documentElement.clientHeight
  const isPortrait = height > width

  const scale = isPortrait ? width / MIN_PORTRAIT_WIDTH : height / MIN_LANDSCAPE_HEIGHT
  return Math.min(1, scale)
}

/**
 * Keeps `--ui-scale` (between 0 and 1) up to date on the root element. It is
 * 1 at normal sizes, and goes below 1 only when the viewport is smaller than
 * the minimum above (strong browser zoom, very small window).
 */
export function useUiScale() {
  useLayoutEffect(() => {
    const root = document.documentElement

    const update = () => {
      root.style.setProperty('--ui-scale', computeUiScale().toFixed(4))
    }

    update()
    // The browser zoom fires a `resize` (the viewport changes size in CSS px).
    window.addEventListener('resize', update)
    return () => {
      window.removeEventListener('resize', update)
      root.style.removeProperty('--ui-scale')
    }
  }, [])
}