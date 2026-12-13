import { useEffect } from 'react'
import { useTranslation } from 'react-i18next'
import { MORE_MENU_ITEMS, type ToolbarItem, type ToolbarItemId } from '../../data/ToolbarItems'
import type { Action } from '../../gamelogic/entities/actions/Action'
import { BottomSheet } from '../BottomSheet/BottomSheet'
import { CharacterHint } from '../CharacterHint/CharacterHint'
import { HistoryPanel } from '../HistoryPanel/HistoryPanel'
import { Icon } from '../Icon/Icon'
import { Tooltip } from '../Tooltip/Tooltip'
import './MoreSheet.css'

export const MORE_SHEET_ID = 'more-sheet'

type MoreSheetProps = {
  actions: readonly Action[]
  disabled: Partial<Record<ToolbarItemId, boolean>>
  onClose: () => void
  /** Each of these closes the sheet first (destructive, or opens a modal). */
  onSelectItem: (item: ToolbarItem) => void
  onRestore: (index: number) => void
  onShare: () => void
}

/**
 * Content of the "more" button (portrait only): the history, the hint about
 * the characters (as in the side panel in landscape), then the actions that
 * are in the toolbar in landscape.
 */
export function MoreSheet({ actions, disabled, onClose, onSelectItem, onRestore, onShare }: MoreSheetProps) {
  const { t } = useTranslation('toolbar')

  // The "more" button only exists in portrait: the sheet must not stay open in landscape.
  useEffect(() => {
    const landscape = window.matchMedia('(orientation: landscape)')
    const handleChange = (event: MediaQueryListEvent) => {
      if (event.matches) onClose()
    }
    landscape.addEventListener('change', handleChange)
    return () => landscape.removeEventListener('change', handleChange)
  }, [onClose])

  return (
    <BottomSheet id={MORE_SHEET_ID} labelledBy="more-sheet-title" onClose={onClose}>
      <h2 id="more-sheet-title" className="sr-only">
        {t('items.more')}
      </h2>

      <HistoryPanel actions={actions} orientation="horizontal" onRestore={onRestore} onShare={onShare} />

      <CharacterHint className="more-sheet__hint" />

      <div className="more-sheet__grid">
        {MORE_MENU_ITEMS.map((item) => (
          <Tooltip key={item.id} content={t(`tooltips.${item.id}`)} accessibleName={t(`items.${item.id}`)}>
            {(tooltipProps) => (
              <button
                {...tooltipProps}
                type="button"
                className={`more-sheet__item${item.current ? ' more-sheet__item--current' : ''}`}
                aria-current={item.current ? 'page' : undefined}
                disabled={disabled[item.id] ?? false}
                onClick={() => onSelectItem(item)}
              >
                <Icon icon={item.icon} />
                <span className="more-sheet__label">{t(`items.${item.id}`)}</span>
              </button>
            )}
          </Tooltip>
        ))}
      </div>
    </BottomSheet>
  )
}
