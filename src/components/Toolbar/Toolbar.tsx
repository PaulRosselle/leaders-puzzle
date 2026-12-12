import type { CSSProperties, RefObject } from 'react'
import { useTranslation } from 'react-i18next'
import { TOOLBAR_ITEMS, type ToolbarGroup, type ToolbarItemId } from '../../data/ToolbarItems'
import { ToolbarButton, type ToolbarBadge } from './ToolbarButton'
import './Toolbar.css'

type ToolbarProps = {
  /** Action of each button. A button without action does nothing. */
  actions?: Partial<Record<ToolbarItemId, () => void>>
  /** Buttons to display as disabled (e.g. `{ undo: !canUndo }`). */
  disabled?: Partial<Record<ToolbarItemId, boolean>>
  /** The "more" button opens the sheet with this id (see MoreSheet). */
  more?: { sheetId: string; open: boolean; buttonRef: RefObject<HTMLButtonElement | null> }
  /** Counter displayed on a button (under the icon, or after the label when there is room). */
  badges?: Partial<Record<ToolbarItemId, ToolbarBadge>>
}

const GROUPS: readonly ToolbarGroup[] = ['main', 'start', 'end']

/*
 * What the vertical bar (landscape) holds, read by Toolbar.css to size the
 * buttons so that they always fit: the number of buttons, the number of
 * gaps between them, and the number of badges (see `landscapeLayout`).
 * Hidden items (`portrait`) are not flex items, so they add no gap; every
 * group is rendered, even when empty.
 */
const LANDSCAPE_ITEMS = TOOLBAR_ITEMS.filter((item) => item.visibleOn !== 'portrait')
const LANDSCAPE_BASE_LAYOUT = {
  '--toolbar-landscape-count': Math.max(1, LANDSCAPE_ITEMS.length),
  '--toolbar-landscape-item-gaps': GROUPS.reduce((gaps, group) => {
    const count = LANDSCAPE_ITEMS.filter((item) => item.group === group).length
    return gaps + Math.max(0, count - 1)
  }, 0),
  '--toolbar-landscape-group-gaps': GROUPS.length - 1,
}

/** A badge under an icon makes its button taller (see Toolbar.css). */
function landscapeLayout(badges: Partial<Record<ToolbarItemId, ToolbarBadge>>): CSSProperties {
  return {
    ...LANDSCAPE_BASE_LAYOUT,
    '--toolbar-landscape-badges': LANDSCAPE_ITEMS.filter((item) => badges[item.id] !== undefined).length,
  } as CSSProperties
}

/**
 * Landscape: vertical bar on the left. Portrait: horizontal bar at the bottom.
 * The switch is done in CSS only (see Toolbar.css), as well as the labels
 * (landscape only), displayed when the space given by the layout is big enough.
 */
export function Toolbar({ actions = {}, disabled = {}, more, badges = {} }: ToolbarProps) {
  const { t } = useTranslation('toolbar')

  return (
    <div className="toolbar" role="toolbar" aria-label={t('label')} style={landscapeLayout(badges)}>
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
                badge={badges[item.id]}
              />
            )
          })}
        </div>
      ))}
    </div>
  )
}