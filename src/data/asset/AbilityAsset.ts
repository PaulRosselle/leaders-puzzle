import type { PortraitAbility } from '../portrait/PortraitAbilities'

const ABILITY_FILE_KEYS = {
  active: 'ability_active',
  passive: 'ability_passive',
  special: 'ability_special',
  leader: 'leader',
} as const satisfies Record<PortraitAbility, string>

const ABILITY_FILES = import.meta.glob<string>('../../assets/abilities/*.webp', {
  eager: true,
  query: '?url',
  import: 'default',
})

function buildAbilityAssets(): Record<PortraitAbility, string> {
  const entries = Object.entries(ABILITY_FILE_KEYS).map(([ability, fileName]) => {
    const path = `../../assets/abilities/${fileName}.webp`
    const url = ABILITY_FILES[path]
    if (url === undefined) {
      throw new Error(`Missing ability asset: ${path}`)
    }
    return [ability, url]
  })
  return Object.fromEntries(entries) as Record<PortraitAbility, string>
}

export const ABILITY_ASSETS: Record<PortraitAbility, string> = buildAbilityAssets()

/** URL of the icon (undefined if the file does not exist). */
export function getAbilitySource(ability: PortraitAbility): string | undefined {
  return ABILITY_ASSETS[ability]
}