import { HighlightColor } from '../highlight/HighlightColor'

export type HighlightGradient = {
  readonly start: string
  readonly end: string
}

export const HIGHLIGHT_GRADIENTS: Readonly<Record<HighlightColor, HighlightGradient>> = {
  [HighlightColor.Default]: { start: '#f07800', end: '#e2C664' },
  [HighlightColor.Red]:     { start: '#e10000', end: '#ff9482' },
  [HighlightColor.Blue]:    { start: '#4973dc', end: '#86ddee' },
  [HighlightColor.Green]:   { start: '#0e853c', end: '#99ea91' },
  [HighlightColor.Neon]:    { start: '#dd70c4', end: '#96d0f4' },
}