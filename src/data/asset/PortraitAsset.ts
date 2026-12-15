import { CharacterType } from '../../gamelogic/enums/CharacterType'
import { CHARACTER_PORTRAITS, type CharacterPortrait } from '../portrait/CharacterPortrait'
import { SKIN_ENTRIES } from '../skin/SkinSeries'
import { SkinType } from '../skin/SkinType'

/**
 * Automatic import of each portrait: `assets/portraits/<name>.webp` for the
 * default skin, `assets/portraits/<series>/<name>.webp` for the series.
 * With `eager`, Vite only gives the URLs: an image is downloaded when it is displayed.
 */
const files = import.meta.glob<string>('../../assets/portraits/*.webp', {
  eager: true,
  import: 'default',
})

const skinFiles = import.meta.glob<string>('../../assets/portraits/*/*.webp', {
  eager: true,
  import: 'default',
})

const PORTRAIT_SOURCES = new Map<string, string>()

for (const [path, source] of Object.entries(files)) {
  const name = /([^/]+)\.webp$/.exec(path)?.[1]
  if (name !== undefined) {
    PORTRAIT_SOURCES.set(name, source)
  }
}

function skinPortraitKey(skin: SkinType, portrait: CharacterPortrait): string {
  return `${skin}/${portrait}`
}

/** Portraits of the series, for each character they offer (required). */
const SKIN_PORTRAIT_SOURCES = new Map<string, string>()

for (const { skin, character } of SKIN_ENTRIES) {
  const portrait = CHARACTER_PORTRAITS[character]
  const path = `../../assets/portraits/${skin}/${portrait}.webp`
  const source = skinFiles[path]
  if (source === undefined) {
    throw new Error(`Missing portrait asset: ${path}`)
  }
  SKIN_PORTRAIT_SOURCES.set(skinPortraitKey(skin, portrait), source)
}

/**
 * URL of the portrait of a character, in the given skin (default portrait if
 * the series does not offer it; undefined if the file does not exist).
 */
export function getPortraitSource(character: CharacterType, skin: SkinType = SkinType.Default): string | undefined {
  const portrait = CHARACTER_PORTRAITS[character]
  if (skin !== SkinType.Default) {
    const source = SKIN_PORTRAIT_SOURCES.get(skinPortraitKey(skin, portrait))
    if (source !== undefined) return source
  }
  return PORTRAIT_SOURCES.get(portrait)
}
