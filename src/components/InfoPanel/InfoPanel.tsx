import type { ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import restartIcon from '../../assets/icons/restart.svg'
import undoIcon from '../../assets/icons/undo.svg'
import { ToolbarIcon } from '../Toolbar/ToolbarIcon'
import './InfoPanel.css'

type InfoPanelProps = {
  /** Number, difficulty and objective of the puzzle (see IdentityPanel). */
  identity: ReactNode
  onRestart: () => void
  onUndo: () => void
  canRestart: boolean
  canUndo: boolean
}

/**
 * Second information zone: side panel in landscape, top bar in portrait.
 * In portrait, only the identity is displayed: the history and the actions
 * are in the toolbar at the bottom (see Toolbar). The switch is done in CSS.
 */
export function InfoPanel({ identity, onRestart, onUndo, canRestart, canUndo }: InfoPanelProps) {
  const { t } = useTranslation('infoPanel')
  const { t: tToolbar } = useTranslation('toolbar')

  return (
    <aside className="info-panel" aria-label={t('label')}>
      {identity}
      {/* Temporary placeholder, replaced by the history panel. */}
      <section className="info-panel__area info-panel__area--history">History</section>

      <div className="info-panel__actions">
        <button
          type="button"
          className="info-panel__button info-panel__button--restart"
          title={tToolbar('tooltips.restart')}
          disabled={!canRestart}
          onClick={onRestart}
        >
          <ToolbarIcon icon={restartIcon} />
          <span className="info-panel__button-label">{tToolbar('items.restart')}</span>
        </button>
        <button
          type="button"
          className="info-panel__button info-panel__button--undo"
          title={tToolbar('tooltips.undo')}
          disabled={!canUndo}
          onClick={onUndo}
        >
          <ToolbarIcon icon={undoIcon} />
          <span className="info-panel__button-label">{tToolbar('items.undo')}</span>
        </button>
      </div>
    </aside>
  )
}
