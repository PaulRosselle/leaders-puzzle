import { useState, type RefObject } from 'react'
import type { Puzzle } from '../../data/puzzle/Puzzle'
import type { ToolbarItem, ToolbarItemId } from '../../data/ToolbarItems'
import type { Action } from '../../gamelogic/entities/actions/Action'
import { ImportModal } from '../ImportModal/ImportModal'
import { MoreSheet } from '../MoreSheet/MoreSheet'
import { PuzzlesModal } from '../PuzzlesModal/PuzzlesModal'
import { SettingsModal } from '../SettingsModal/SettingsModal'
import { ShareModal } from '../ShareModal/ShareModal'

/**
 * Window opened on top of the game by the player: a modal, or the "more"
 * sheet. Only one at a time: opening one closes the other. The modals that
 * open by themselves (errors of the puzzle, end of the game) are apart.
 */
export type Overlay = 'import' | 'puzzles' | 'settings' | 'share' | 'more'

type PuzzleScreenModalsProps = {
  /** Window to display (null: none). */
  overlay: Overlay | null
  onOpen: (overlay: Overlay) => void
  onClose: () => void
  /** Current puzzle (null for an imported one that is in no list). */
  puzzle: Puzzle | null
  /** Actions played in the game (history). */
  actions: readonly Action[]
  onRestoreToAction: (index: number) => void
  onSelectPuzzle: (code: string) => void
  /** Result of a share, to confirm with a toast. */
  onShareDone: (outcome: 'copied' | 'downloaded' | 'shared' | 'shareFailed') => void
  /** Same buttons as the toolbar, in the "more" sheet. */
  toolbarActions: Partial<Record<ToolbarItemId, () => void>>
  toolbarDisabled: Partial<Record<ToolbarItemId, boolean>>
  /** The focus goes back to this button when the "more" sheet runs something. */
  moreButtonRef: RefObject<HTMLButtonElement | null>
}

/** The windows the player opens on top of the game (see Overlay). */
export function PuzzleScreenModals({
  overlay,
  onOpen,
  onClose,
  puzzle,
  actions,
  onRestoreToAction,
  onSelectPuzzle,
  onShareDone,
  toolbarActions,
  toolbarDisabled,
  moreButtonRef,
}: PuzzleScreenModalsProps) {
  // Name typed for a custom puzzle: kept while the share modal is closed
  // (this component stays mounted), but not saved.
  const [customName, setCustomName] = useState('')

  /**
   * Everything done from the "more" sheet closes it first: going back in the
   * history is destructive, and a modal replaces the sheet. The focus goes back
   * to the "more" button first, so that a modal gives it back there when closed.
   */
  const runFromMore = (run: () => void) => {
    moreButtonRef.current?.focus()
    onClose()
    run()
  }

  switch (overlay) {
    case 'import':
      return <ImportModal onSubmit={onSelectPuzzle} onClose={onClose} />
    case 'puzzles':
      return <PuzzlesModal currentPuzzle={puzzle} onSelect={onSelectPuzzle} onClose={onClose} />
    case 'settings':
      return <SettingsModal onClose={onClose} />
    case 'share':
      return (
        <ShareModal
          actions={actions}
          puzzle={puzzle}
          customName={customName}
          onCustomNameChange={setCustomName}
          onClose={onClose}
          onDone={onShareDone}
        />
      )
    case 'more':
      return (
        <MoreSheet
          actions={actions}
          disabled={toolbarDisabled}
          onClose={onClose}
          onSelectItem={(item: ToolbarItem) => runFromMore(() => toolbarActions[item.id]?.())}
          onRestore={(index) => runFromMore(() => onRestoreToAction(index))}
          onShare={() => runFromMore(() => onOpen('share'))}
        />
      )
    case null:
      return null
  }
}