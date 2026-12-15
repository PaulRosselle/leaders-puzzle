import { CharacterType } from '../../gamelogic/enums/CharacterType'
import { SkinType, type SeriesSkinType } from './SkinType'

/**
 * Characters covered by each series. Every character listed here must have
 * its two pieces and its portrait in the folders of the series (checked when
 * the assets are loaded, see CharacterAsset and PortraitAsset).
 */
export const SKIN_SERIES: Record<SeriesSkinType, readonly CharacterType[]> = {
  [SkinType.LaughingMoonSage]: [CharacterType.Illusionist, CharacterType.RoyalGuard, CharacterType.Vizier],
  [SkinType.ShadowOfTheOpalWood]: [CharacterType.Assassin, CharacterType.Wanderer, CharacterType.Wisp],
}

/**
 * Skin chosen for each character. Only the choices that differ from
 * `SkinType.Default` are kept (a missing character uses the default skin).
 */
export type CharacterSkins = Partial<Record<CharacterType, SeriesSkinType>>

const SERIES_SKINS = Object.keys(SKIN_SERIES) as SeriesSkinType[]

/** Every (series, character) pair offered, in the order of the series. */
export const SKIN_ENTRIES: readonly { skin: SeriesSkinType; character: CharacterType }[] = SERIES_SKINS.flatMap(
  (skin) => SKIN_SERIES[skin].map((character) => ({ skin, character })),
)

/** Characters that have at least one alternative skin. */
export const SKINNABLE_CHARACTERS: readonly CharacterType[] = [...new Set(SKIN_ENTRIES.map(({ character }) => character))]

/** The series offers this character. */
export function isSkinAvailable(character: CharacterType, skin: SkinType): skin is SeriesSkinType {
  return skin !== SkinType.Default && (SKIN_SERIES[skin]?.includes(character) ?? false)
}

/** Choices offered for a character: the default skin first, then its series. */
export function getAvailableSkins(character: CharacterType): SkinType[] {
  return [SkinType.Default, ...SERIES_SKINS.filter((skin) => SKIN_SERIES[skin].includes(character))]
}

/** Skin displayed for a character (the default one if no valid choice was made). */
export function resolveSkin(skins: CharacterSkins, character: CharacterType): SkinType {
  const skin = skins[character]
  return skin !== undefined && isSkinAvailable(character, skin) ? skin : SkinType.Default
}

/** New choices with this skin for this character (the default skin removes the entry). */
export function withCharacterSkin(skins: CharacterSkins, character: CharacterType, skin: SkinType): CharacterSkins {
  const next = { ...skins }
  if (isSkinAvailable(character, skin)) {
    next[character] = skin
  } else {
    delete next[character]
  }
  return next
}

/** Number of characters that do not use their default skin. */
export function countCustomSkins(skins: CharacterSkins): number {
  return SKINNABLE_CHARACTERS.filter((character) => resolveSkin(skins, character) !== SkinType.Default).length
}

/**
 * Reads saved choices: keeps only the valid entries (known character, series
 * that offers it). Anything else is dropped, so a bad value never breaks the app.
 */
export function parseCharacterSkins(value: unknown): CharacterSkins {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) return {}

  let skins: CharacterSkins = {}
  for (const [key, skin] of Object.entries(value as Record<string, unknown>)) {
    const character = Number(key) as CharacterType
    if (typeof skin === 'string' && CharacterType[character] !== undefined && isSkinAvailable(character, skin as SkinType)) {
      skins = withCharacterSkin(skins, character, skin as SkinType)
    }
  }
  return skins
}
