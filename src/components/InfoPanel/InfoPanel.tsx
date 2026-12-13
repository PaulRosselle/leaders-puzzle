import type { ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import restartIcon from '../../assets/icons/restart.svg'
import undoIcon from '../../assets/icons/undo.svg'
import { Button } from '../Button/Button'
import { CharacterHint } from '../CharacterHint/CharacterHint'
import './InfoPanel.css'

type InfoPanelProps = {
  /** Number, difficulty and objective of the puzzle (see IdentityPanel). */
  identity: ReactNode
  /** Actions played (see HistoryPanel). Hidden in portrait. */
  history: ReactNode
  onRestart: () => void
  onUndo: () => void
  canRestart: boolean
  canUndo: boolean
}

/**
 * Second information zone: side panel in landscape, top bar in portrait.
 * In portrait, only the identity is displayed: the actions are in the toolbar
 * at the bottom (see Toolbar), the history and the hint about the characters
 * are in the "more" sheet. The switch is done in CSS.
 */
export function InfoPanel({ identity, history, onRestart, onUndo, canRestart, canUndo }: InfoPanelProps) {
  const { t } = useTranslation('infoPanel')
  const { t: tToolbar } = useTranslation('toolbar')

  return (
    <aside className="info-panel" aria-label={t('label')}>
      {identity}
      <div className="info-panel__history">{history}</div>
      <CharacterHint className="info-panel__hint" />

      {/* Always stacked: restart on top, undo (the most used) at the bottom. */}
      <div className="info-panel__actions">
        <Button
          icon={restartIcon}
          variant="secondary"
          tooltip={{ title: tToolbar('tooltips.restart'), shortcut: tToolbar('shortcuts.restart') }}
          disabled={!canRestart}
          onClick={onRestart}
        >
          {tToolbar('items.restart')}
        </Button>
        <Button
          icon={undoIcon}
          variant="primary"
          tooltip={{ title: tToolbar('tooltips.undo'), shortcut: tToolbar('shortcuts.undo') }}
          disabled={!canUndo}
          onClick={onUndo}
        >
          {tToolbar('items.undo')}
        </Button>
      </div>
    </aside>
  )
}
