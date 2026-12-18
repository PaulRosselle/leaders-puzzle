import { useTranslation } from 'react-i18next'
import type { ToolbarBadge } from '../components/Toolbar/ToolbarButton'
import type { PuzzleProgress } from '../data/puzzle/CompletedPuzzles'
import type { PuzzleKind } from '../data/puzzle/Puzzle'
import type { ToolbarItemId } from '../data/ToolbarItems'
import type { GameContext } from '../gamelogic/entities/states/GameContext'
import { openInEditor } from '../utils/openInEditor'

type ToolbarInput = {
  context: GameContext | null
  undo: () => void
  canUndo: boolean
  restart: () => void
  canRestart: boolean
  /** Progress of the list counted by the badge of the "puzzles" button. */
  progress: PuzzleProgress
  progressList: PuzzleKind
  onOpenPuzzles: () => void
  onOpenImport: () => void
  onOpenSettings: () => void
  onToggleMore: () => void
}

/**
 * What each button of the toolbar does, which ones are disabled, and the
 * counter of the "puzzles" button. The "more" sheet uses the same actions.
 */
export function useToolbar({
  context,
  undo,
  canUndo,
  restart,
  canRestart,
  progress,
  progressList,
  onOpenPuzzles,
  onOpenImport,
  onOpenSettings,
  onToggleMore,
}: ToolbarInput) {
  const { t: tPuzzles } = useTranslation('puzzles')

  const actions: Partial<Record<ToolbarItemId, () => void>> = {
    undo,
    restart,
    edit: () => { if (context) openInEditor(context) },
    grid: onOpenPuzzles,
    import: onOpenImport,
    settings: onOpenSettings,
    more: onToggleMore,
  }

  const disabled: Partial<Record<ToolbarItemId, boolean>> = {
    undo: !canUndo,
    restart: !canRestart,
    edit: context === null,
  }

  const badges: Partial<Record<ToolbarItemId, ToolbarBadge>> = {
    grid: {
      text: `${progress.completed}/${progress.total}`,
      label: tPuzzles('progress', { completed: progress.completed, total: progress.total }),
      // The badge alone does not say which list it counts, nor that it counts the puzzles solved.
      hint: tPuzzles('listProgress', {
        list: tPuzzles(`tabs.${progressList}`),
        completed: progress.completed,
        total: progress.total,
      }),
    },
  }

  return { actions, disabled, badges }
}