import arrowDownIcon from '../../assets/icons/arrow-down.svg'
import arrowRightIcon from '../../assets/icons/arrow-right.svg'
import { getAbilitySource } from '../asset/AbilityAsset'
import { getPieceSource } from '../asset/CharacterAsset'
import { resolveSkin, type CharacterSkins } from '../skin/SkinSeries'
import { SkinType } from '../skin/SkinType'
import { loadImageElement } from '../../utils/imageCache'
import { PositionLabelMapper } from '../parser/PositionLabelMapper'
import type { Action } from '../../gamelogic/entities/actions/Action'
import type { Character } from '../../gamelogic/entities/core/Character'
import type { ShareOrientation } from '../../settings/Settings'
import { describeAction, type ActionAbility } from './ActionDescription'

export type HistoryImageOptions = {
  /**
   * `horizontal`: entries side by side, elements of an entry in a column.
   * `vertical`: entries stacked, elements of an entry on a row.
   */
  orientation: ShareOrientation
  /** Drawn above the history (`null`: no title). */
  title: string | null
  /** Skins chosen in the settings (same pieces as on the board). */
  skins: CharacterSkins
}

/*
 * Small on purpose: the image is meant to be inserted compactly in a
 * conversation. Same layout as the history panel (see HistoryPanel.css).
 */
const ELEMENT_SIZE = 32 // Pieces, ability icon, coordinates.
const ELEMENT_GAP = 4 // Between two elements of an entry.
const ARROW_LENGTH = 11 // Arrow before a transformed character (narrower than an element).
const ARROW_GAP = 4 // Between the arrow and its neighbours.
/** Part of the lucide icons (24 units) covered by the arrow itself. */
const ARROW_ICON_COVERAGE = 16 / 24
const ENTRY_PADDING = 3
const ENTRY_GAP = 6 // Between two entries.
const ENTRY_RADIUS = 8
const MARGIN = 8 // Around the image.
const TITLE_SIZE = 22
const TITLE_GAP = 6 // Between the title and the history.
export const HISTORY_IMAGE_SCALE = 2

const FONT_FAMILY = '"Bebas Neue Adjusted", sans-serif'

type Element =
  | { kind: 'piece'; character: Character }
  | { kind: 'ability'; ability: ActionAbility }
  | { kind: 'arrow' }
  | { kind: 'text'; text: string }

/** Length of an element along its entry. */
function elementLength(element: Element): number {
  return element.kind === 'arrow' ? ARROW_LENGTH : ELEMENT_SIZE
}

/** Space between two consecutive elements of an entry. */
function elementGap(before: Element, after: Element): number {
  return before.kind === 'arrow' || after.kind === 'arrow' ? ARROW_GAP : ELEMENT_GAP
}

/** Offset of each element from the start of its entry content, then the total length. */
function layoutElements(elements: readonly Element[]): { offsets: number[]; length: number } {
  const offsets: number[] = []
  let length = 0
  elements.forEach((element, index) => {
    if (index > 0) length += elementGap(elements[index - 1], element)
    offsets.push(length)
    length += elementLength(element)
  })
  return { offsets, length }
}

/** Colors of the app (index.css), so that the image follows the theme. */
function readColors() {
  const style = getComputedStyle(document.documentElement)
  const read = (name: string, fallback: string) => style.getPropertyValue(name).trim() || fallback

  return {
    background: read('--bar-bg', '#151719'),
    entry: read('--bar-card-bg', '#1e2022'),
    text: read('--text-1', '#EBDFC7'),
    arrow: read('--text-2', '#857F73'),
    title: read('--app-golden', '#EDAE32'),
  }
}

/** Decoded images, shared with the board (see imageCache). */
function loadImage(source: string): Promise<HTMLImageElement> {
  return loadImageElement(source)
}

const tintedIcons = new Map<string, Promise<HTMLImageElement>>()

/**
 * Loads a monochrome icon painted with `color`: its `currentColor` would be
 * black once drawn on a canvas (in the app, icons are masks, see Icon).
 * Fetched once per icon and color; a failure can be tried again later.
 */
function loadTintedIcon(source: string, color: string): Promise<HTMLImageElement> {
  const key = `${color}|${source}`
  let promise = tintedIcons.get(key)
  if (promise === undefined) {
    promise = (async () => {
      const response = await fetch(source)
      if (!response.ok) throw new Error(`Unable to load ${source} (${response.status})`)
      const svg = (await response.text()).replaceAll('currentColor', color)
      return loadImage(`data:image/svg+xml,${encodeURIComponent(svg)}`)
    })()
    tintedIcons.set(key, promise)
    promise.catch(() => tintedIcons.delete(key))
  }
  return promise
}

function getElements(action: Action): Element[] {
  const { source, ability, target, transformedInto, destination } = describeAction(action)
  const elements: Element[] = [{ kind: 'piece', character: source }]

  if (ability) elements.push({ kind: 'ability', ability })
  if (target) elements.push({ kind: 'piece', character: target })
  if (transformedInto) elements.push({ kind: 'arrow' }, { kind: 'piece', character: transformedInto })
  if (destination) elements.push({ kind: 'text', text: PositionLabelMapper.toLabel(destination).toUpperCase() })

  return elements
}

function pieceSource(character: Character, skins: CharacterSkins): string {
  return getPieceSource(character.team, character.characterType, resolveSkin(skins, character.characterType))
}

/** At least one piece of the image would not look the same with these skins. */
export function historyImageUsesSkins(actions: readonly Action[], skins: CharacterSkins): boolean {
  return actions
    .flatMap(getElements)
    .some((element) => element.kind === 'piece' && resolveSkin(skins, element.character.characterType) !== SkinType.Default)
}

/** Draws the history in a PNG image. */
export async function createHistoryImage(actions: readonly Action[], options: HistoryImageOptions): Promise<Blob> {
  const entries = actions.map(getElements)
  const abilitySources: Record<ActionAbility, string | undefined> = {
    active: getAbilitySource('active'),
    special: getAbilitySource('special'),
  }

  // Everything the drawing needs, loaded before measuring and drawing.
  const sources = new Set<string>()
  for (const elements of entries) {
    for (const element of elements) {
      if (element.kind === 'piece') sources.add(pieceSource(element.character, options.skins))
      if (element.kind === 'ability') {
        const source = abilitySources[element.ability]
        if (source) sources.add(source)
      }
    }
  }
  const horizontal = options.orientation === 'horizontal'
  const colors = readColors()
  const hasArrow = entries.some((elements) => elements.some((element) => element.kind === 'arrow'))

  const [images, , arrowImage] = await Promise.all([
    Promise.all([...sources].map(async (source) => [source, await loadImage(source)] as const)).then(
      (loaded) => new Map(loaded),
    ),
    // A font that cannot be loaded is replaced by the fallback one: never blocking.
    document.fonts.load(`${ELEMENT_SIZE}px ${FONT_FAMILY}`).catch(() => []),
    // Arrow pointing to the next element: right on a row, down in a column.
    hasArrow ? loadTintedIcon(horizontal ? arrowDownIcon : arrowRightIcon, colors.arrow) : null,
  ])

  // ---------- Measures ----------

  // Every entry has the size of the longest one (as in the panel).
  const layouts = entries.map(layoutElements)
  const maxLength = Math.max(ELEMENT_SIZE, ...layouts.map((layout) => layout.length))
  const entryLength = 2 * ENTRY_PADDING + maxLength
  const entryThickness = 2 * ENTRY_PADDING + ELEMENT_SIZE
  const entryWidth = horizontal ? entryThickness : entryLength
  const entryHeight = horizontal ? entryLength : entryThickness

  const count = Math.max(1, entries.length)
  const historyWidth = horizontal ? count * entryWidth + (count - 1) * ENTRY_GAP : entryWidth
  const historyHeight = horizontal ? entryHeight : count * entryHeight + (count - 1) * ENTRY_GAP

  const canvas = document.createElement('canvas')
  const context = canvas.getContext('2d')
  if (context === null) throw new Error('Canvas 2D is not available')

  const titleFont = `${TITLE_SIZE}px ${FONT_FAMILY}`
  context.font = titleFont
  const titleWidth = options.title ? Math.ceil(context.measureText(options.title).width) : 0
  const titleHeight = options.title ? TITLE_SIZE + TITLE_GAP : 0
  
  const width = 2 * MARGIN + Math.max(historyWidth, titleWidth)
  const height = 2 * MARGIN + titleHeight + historyHeight

  canvas.width = Math.round(width * HISTORY_IMAGE_SCALE)
  canvas.height = Math.round(height * HISTORY_IMAGE_SCALE)
  context.scale(HISTORY_IMAGE_SCALE, HISTORY_IMAGE_SCALE)
  context.imageSmoothingQuality = 'high'

  // ---------- Drawing ----------

  context.fillStyle = colors.background
  context.fillRect(0, 0, width, height)

  if (options.title) {
    context.font = titleFont
    context.fillStyle = colors.title
    context.textAlign = 'left'
    context.textBaseline = 'top'
    context.fillText(options.title, MARGIN, MARGIN + 2) // Bebas Neue sits a bit high.
  }

  const top = MARGIN + titleHeight
  context.font = `${Math.round(ELEMENT_SIZE * 0.8)}px ${FONT_FAMILY}`
  context.textAlign = 'center'
  context.textBaseline = 'middle'

  entries.forEach((elements, index) => {
    const entryX = MARGIN + (horizontal ? index * (entryWidth + ENTRY_GAP) : 0)
    const entryY = top + (horizontal ? 0 : index * (entryHeight + ENTRY_GAP))

    context.fillStyle = colors.entry
    context.beginPath()
    context.roundRect(entryX, entryY, entryWidth, entryHeight, ENTRY_RADIUS)
    context.fill()

    elements.forEach((element, position) => {
      const offset = ENTRY_PADDING + layouts[index].offsets[position]
      const x = entryX + (horizontal ? ENTRY_PADDING : offset)
      const y = entryY + (horizontal ? offset : ENTRY_PADDING)

      switch (element.kind) {
        case 'piece': {
          const image = images.get(pieceSource(element.character, options.skins))
          if (!image) break
          context.save()
          context.beginPath()
          context.arc(x + ELEMENT_SIZE / 2, y + ELEMENT_SIZE / 2, ELEMENT_SIZE / 2, 0, Math.PI * 2)
          context.clip()
          context.drawImage(image, x, y, ELEMENT_SIZE, ELEMENT_SIZE)
          context.restore()
          break
        }
        case 'ability': {
          const source = abilitySources[element.ability]
          const image = source ? images.get(source) : undefined
          const inset = Math.round(ELEMENT_SIZE * 0.08)
          if (image) context.drawImage(image, x + inset, y + inset, ELEMENT_SIZE - 2 * inset, ELEMENT_SIZE - 2 * inset)
          break
        }
        case 'arrow': {
          if (!arrowImage) break
          // The icon is enlarged so that the arrow itself (without the inner margin
          // of the icon) covers ARROW_LENGTH, centered in the thickness of the entry.
          const iconSize = ARROW_LENGTH / ARROW_ICON_COVERAGE
          const centerX = x + (horizontal ? ELEMENT_SIZE : ARROW_LENGTH) / 2
          const centerY = y + (horizontal ? ARROW_LENGTH : ELEMENT_SIZE) / 2
          context.drawImage(arrowImage, centerX - iconSize / 2, centerY - iconSize / 2, iconSize, iconSize)
          break
        }
        case 'text': {
          // Centered on the glyphs themselves: the metrics of the font (Bebas sits
          // high, digits have side bearings) would offset the text in its box.
          const metrics = context.measureText(element.text)
          const textX = x + ELEMENT_SIZE / 2 + (metrics.actualBoundingBoxLeft - metrics.actualBoundingBoxRight) / 2
          const textY = y + ELEMENT_SIZE / 2 + (metrics.actualBoundingBoxAscent - metrics.actualBoundingBoxDescent) / 2
          context.fillStyle = colors.text
          context.fillText(element.text, textX, textY)
          break
        }
      }
    })
  })

  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error('Unable to export the image'))), 'image/png')
  })
}
