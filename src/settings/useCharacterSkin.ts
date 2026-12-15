import { useCallback } from 'react'
import { resolveSkin } from '../data/skin/SkinSeries'
import type { SkinType } from '../data/skin/SkinType'
import type { CharacterType } from '../gamelogic/enums/CharacterType'
import { useSettings } from './useSettings'

/** Skin displayed for each character, according to the settings. */
export function useCharacterSkin(): (character: CharacterType) => SkinType {
  const { characterSkins } = useSettings().settings
  return useCallback((character: CharacterType) => resolveSkin(characterSkins, character), [characterSkins])
}
