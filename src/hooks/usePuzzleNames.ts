import { useCallback } from 'react'
import { useTranslation } from 'react-i18next'
import type { Puzzle } from '../data/puzzle/Puzzle'

/**
 * Names of a puzzle, the same everywhere (identity panel, share image,
 * tooltips): "Puzzle #12" / "#12" for an official puzzle, its own name for a
 * community puzzle (no shorter form: the CSS cuts it if needed).
 */
export function usePuzzleNames() {
  const { t } = useTranslation('identity')

  const longName = useCallback(
    (puzzle: Puzzle) => (puzzle.kind === 'official' ? t('number', { id: puzzle.id }) : puzzle.name),
    [t],
  )
  const shortName = useCallback(
    (puzzle: Puzzle) => (puzzle.kind === 'official' ? t('numberShort', { id: puzzle.id }) : puzzle.name),
    [t],
  )

  return { longName, shortName }
}