import { HighlightColor } from '../highlight/HighlightColor'

export const HIGHLIGHT_ASSETS = {
  [HighlightColor.Default]: 'default',
  [HighlightColor.Blue]: 'blue',
  [HighlightColor.Red]: 'red',
  [HighlightColor.Green]: 'green',
  [HighlightColor.Neon]: 'neon',
} as const satisfies Record<HighlightColor, string>


export type HighlightGradient = {
  readonly start: string
  readonly end: string
}

export const HIGHLIGHT_GRADIENTS: Readonly<Record<HighlightColor, HighlightGradient>> = {
  [HighlightColor.Default]: { start: '#f07800', end: '#e2c664' },
  [HighlightColor.Blue]: { start: '#4973dc', end: '#86ddee' },
  [HighlightColor.Red]: { start: '#e10000', end: '#ff9482' },
  [HighlightColor.Green]: { start: '#0e853c', end: '#99ea91' },
  [HighlightColor.Neon]: { start: '#dd70c4', end: '#96d0f4' },
}

/** Highlight color resources. */
const highlightColorFiles = import.meta.glob<string>('../../assets/highlights/highlight_color_*.webp',{
  eager: true,
  import: 'default',
})

export const HIGHLIGHT_COLOR_PREVIEWS: Record<HighlightColor, string> = {} as Record<HighlightColor, string>

for (const [id, asset] of Object.entries(HIGHLIGHT_ASSETS)) {
  const path = `../../assets/highlights/highlight_color_${asset}.webp`
  const preview = highlightColorFiles[path]

  if (preview) {
    HIGHLIGHT_COLOR_PREVIEWS[Number(id) as HighlightColor] = preview
  }
}