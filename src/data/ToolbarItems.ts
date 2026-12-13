import editIcon from '../assets/icons/edit.svg'
import gridIcon from '../assets/icons/grid.svg'
import importIcon from '../assets/icons/import.svg'
import moreIcon from '../assets/icons/more.svg'
import restartIcon from '../assets/icons/restart.svg'
import settingsIcon from '../assets/icons/settings.svg'
import undoIcon from '../assets/icons/undo.svg'

export type ToolbarItemId =
  | 'restart'
  | 'undo'
  | 'grid'
  | 'import'
  | 'edit'
  | 'settings'
  | 'more'

/**
 * Where the item sits in the toolbar (landscape layout):
 * `main` = top of the vertical bar, set apart from the tools (the puzzles);
 * `start` = under it (the tools); `end` = bottom of the vertical bar.
 */
export type ToolbarGroup = 'main' | 'start' | 'end'

/**
 * In which layout the item is displayed:
 * - `landscape`: wide screens (vertical bar on the left);
 * - `portrait`: tall screens (horizontal bar at the bottom);
 * - `both`: always.
 */
export type ToolbarVisibility = 'both' | 'landscape' | 'portrait'

export type ToolbarItem = {
  id: ToolbarItemId
  icon: string
  group: ToolbarGroup
  visibleOn: ToolbarVisibility
  /** Main action of the bar: filled in gold. */
  highlighted?: boolean
  /** Section the player is in (the list of the puzzles): golden tint, `aria-current="page"`. */
  current?: boolean
}

// Order = display order (top to bottom, or left to right).
// The accessible name / tooltip of each item is in the translations: `toolbar.items.<id>`.
// In landscape, "restart" and "undo" are in the info panel (see InfoPanel), not here.
export const TOOLBAR_ITEMS: readonly ToolbarItem[] = [
  { id: 'restart', icon: restartIcon, group: 'start', visibleOn: 'portrait' },
  { id: 'undo', icon: undoIcon, group: 'start', visibleOn: 'portrait', highlighted: true },
  { id: 'grid', icon: gridIcon, group: 'main', visibleOn: 'landscape', current: true },
  { id: 'import', icon: importIcon, group: 'start', visibleOn: 'landscape' },
  { id: 'edit', icon: editIcon, group: 'start', visibleOn: 'landscape' },
  { id: 'settings', icon: settingsIcon, group: 'end', visibleOn: 'landscape' },
  { id: 'more', icon: moreIcon, group: 'end', visibleOn: 'portrait' },
]

/** Items with a keyboard shortcut: its label is in the translations (`toolbar.shortcuts.<id>`). */
export type ToolbarShortcutId = Extract<ToolbarItemId, 'restart' | 'undo'>

export function hasShortcut(id: ToolbarItemId): id is ToolbarShortcutId {
  return id === 'restart' || id === 'undo'
}

/**
 * Items of the "more" sheet (see MoreSheet): the ones that are hidden from the
 * toolbar in the portrait layout (they are directly in the toolbar in landscape).
 */
export const MORE_MENU_ITEMS: readonly ToolbarItem[] = TOOLBAR_ITEMS.filter(
  (item) => item.visibleOn === 'landscape',
)