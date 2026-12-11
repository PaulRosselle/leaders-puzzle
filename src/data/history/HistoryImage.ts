import { getAbilitySource } from '../asset/AbilityAsset'
import { PIECES_ASSETS } from '../asset/CharacterAsset'
import { PositionLabelMapper } from '../parser/PositionLabelMapper'
import type { Action } from '../../gamelogic/entities/actions/Action'
import type { Character } from '../../gamelogic/entities/core/Character'
import type { ShareOrientation } from '../../settings/Settings'
import { describeAction } from './ActionDescription'

export type HistoryImageOptions = {
  /**
   * `horizontal`: entries side by side, elements of an entry in a column.
   * `vertical`: entries stacked, elements of an entry on a row.
   */
  orientation: ShareOrientation
  /** Drawn above the history (`null`: no title). */
  title: string | null
}

/*
 * Small on purpose: the image is meant to be inserted compactly in a
 * conversation. Same layout as the history panel (see HistoryPanel.css).
 */
const ELEMENT_SIZE = 32 // Pieces, ability icon, coordinates.
const ELEMENT_GAP = 4 // Between two elements of an entry.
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
  | { kind: 'ability' }
  | { kind: 'text'; text: string }

/** Colors of the app (index.css), so that the image follows the theme. */
function readColors() {
  const style = getComputedStyle(document.documentElement)
  const read = (name: string, fallback: string) => style.getPropertyValue(name).trim() || fallback

  return {
    background: read('--bar-bg', '#151719'),
    entry: read('--bar-card-bg', '#1e2022'),
    text: read('--text-1', '#EBDFC7'),
    title: read('--app-golden', '#EDAE32'),
  }
}

const imageCache = new Map<string, Promise<HTMLImageElement>>()

function loadImage(source: string): Promise<HTMLImageElement> {
  let promise = imageCache.get(source)
  if (promise === undefined) {
    promise = new Promise((resolve, reject) => {
      const image = new Image()
      image.onload = () => resolve(image)
      image.onerror = () => reject(new Error(`Unable to load ${source}`))
      image.src = source
    })
    imageCache.set(source, promise)
    // A failed load can be tried again later.
    promise.catch(() => imageCache.delete(source))
  }
  return promise
}

function getElements(action: Action): Element[] {
  const { source, isAbility, target, destination } = describeAction(action)
  const elements: Element[] = [{ kind: 'piece', character: source }]

  if (isAbility) elements.push({ kind: 'ability' })
  if (target) elements.push({ kind: 'piece', character: target })
  if (destination) elements.push({ kind: 'text', text: PositionLabelMapper.toLabel(destination).toUpperCase() })

  return elements
}

function pieceSource(character: Character): string {
  return PIECES_ASSETS[character.team][character.characterType]
}

/** Draws the history in a PNG image. */
export async function createHistoryImage(actions: readonly Action[], options: HistoryImageOptions): Promise<Blob> {
  const entries = actions.map(getElements)
  const abilitySource = getAbilitySource('active')

  // Everything the drawing needs, loaded before measuring and drawing.
  const sources = new Set<string>()
  for (const elements of entries) {
    for (const element of elements) {
      if (element.kind === 'piece') sources.add(pieceSource(element.character))
      if (element.kind === 'ability' && abilitySource) sources.add(abilitySource)
    }
  }
  const [images] = await Promise.all([
    Promise.all([...sources].map(async (source) => [source, await loadImage(source)] as const)).then(
      (loaded) => new Map(loaded),
    ),
    // A font that cannot be loaded is replaced by the fallback one: never blocking.
    document.fonts.load(`${ELEMENT_SIZE}px ${FONT_FAMILY}`).catch(() => []),
  ])

  // ---------- Measures ----------

  const horizontal = options.orientation === 'horizontal'
  // Every entry has the size of the longest one (as in the panel).
  const maxElements = Math.max(1, ...entries.map((elements) => elements.length))
  const entryLength = 2 * ENTRY_PADDING + maxElements * ELEMENT_SIZE + (maxElements - 1) * ELEMENT_GAP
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

  const colors = readColors()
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
      const offset = ENTRY_PADDING + position * (ELEMENT_SIZE + ELEMENT_GAP)
      const x = entryX + (horizontal ? ENTRY_PADDING : offset)
      const y = entryY + (horizontal ? offset : ENTRY_PADDING)

      switch (element.kind) {
        case 'piece': {
          const image = images.get(pieceSource(element.character))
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
          const image = abilitySource ? images.get(abilitySource) : undefined
          const inset = Math.round(ELEMENT_SIZE * 0.08)
          if (image) context.drawImage(image, x + inset, y + inset, ELEMENT_SIZE - 2 * inset, ELEMENT_SIZE - 2 * inset)
          break
        }
        case 'text':
          context.fillStyle = colors.text
          context.fillText(element.text, x + ELEMENT_SIZE / 2, y + ELEMENT_SIZE / 2 + 2)
          break
      }
    })
  })

  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error('Unable to export the image'))), 'image/png')
  })
}
