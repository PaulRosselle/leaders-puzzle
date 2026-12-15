/**
 * Series of alternative appearances of the characters.
 *
 * The value is both the name of the asset folders of the series
 * (`assets/pieces/<team>/<value>/`, `assets/portraits/<value>/`) and the value
 * saved in the settings: it must never change once released. A new series can
 * be added anywhere in this list.
 */
export enum SkinType {
  Default = 'default',
  LaughingMoonSage = 'lms',
  ShadowOfTheOpalWood = 'sotow',
}

/** Every skin but the default one: those that have their own assets. */
export type SeriesSkinType = Exclude<SkinType, SkinType.Default>

export const SKIN_TYPES: readonly SkinType[] = Object.values(SkinType)
