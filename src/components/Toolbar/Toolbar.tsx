import type { CSSProperties, RefObject } from 'react'
import { useTranslation } from 'react-i18next'
import { TOOLBAR_ITEMS, type ToolbarGroup, type ToolbarItemId } from '../../data/ToolbarItems'
import { ToolbarButton } from './ToolbarButton'
import './Toolbar.css'

type ToolbarProps = {
  /** Action of each button. A button without action does nothing. */
  actions?: Partial<Record<ToolbarItemId, () => void>>
  /** Buttons to display as disabled (e.g. `{ undo: !canUndo }`). */
  disabled?: Partial<Record<ToolbarItemId, boolean>>
  /** The "more" button opens the sheet with this id (see MoreSheet). */
  more?: { sheetId: string; open: boolean; buttonRef: RefObject<HTMLButtonElement | null> }
}

const GROUPS: readonly ToolbarGroup[] = ['start', 'end']

/*
 * What the vertical bar (landscape) holds, read by Toolbar.css to size the
 * buttons so that they always fit: the number of buttons, and the number of
 * gaps between them. Hidden items (`portrait`) are not flex items, so they
 * add no gap; every group is rendered, even when empty.
 */
const LANDSCAPE_ITEMS = TOOLBAR_ITEMS.filter((item) => item.visibleOn !== 'portrait')
const LANDSCAPE_LAYOUT = {
  '--toolbar-landscape-count': Math.max(1, LANDSCAPE_ITEMS.length),
  '--toolbar-landscape-item-gaps': GROUPS.reduce((gaps, group) => {
    const count = LANDSCAPE_ITEMS.filter((item) => item.group === group).length
    return gaps + Math.max(0, count - 1)
  }, 0),
  '--toolbar-landscape-group-gaps': GROUPS.length - 1,
} as CSSProperties

/**
 * Landscape: vertical bar on the left. Portrait: horizontal bar at the bottom.
 * The switch is done in CSS only (see Toolbar.css), as well as the labels
 * (landscape only), displayed when the space given by the layout is big enough.
 */
export function Toolbar({ actions = {}, disabled = {}, more }: ToolbarProps) {
  const { t } = useTranslation('toolbar')

  return (
    <div className="toolbar" role="toolbar" aria-label={t('label')} style={LANDSCAPE_LAYOUT}>
      {GROUPS.map((group) => (
        <div key={group} className={`toolbar__group toolbar__group--${group}`}>
          {TOOLBAR_ITEMS.filter((item) => item.group === group).map((item) => {
            const isMore = item.id === 'more'

            return (
              <ToolbarButton
                key={item.id}
                item={item}
                disabled={disabled[item.id] ?? false}
                onClick={actions[item.id]}
                buttonRef={isMore ? more?.buttonRef : undefined}
                popup={isMore && more ? { expanded: more.open, controls: more.sheetId } : undefined}
              />
            )
          })}
        </div>
      ))}
    </div>
  )
}