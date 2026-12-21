import { BoardBackground } from "../data/board/BoardBackground"
import { HighlightColor } from "../data/highlight/HighlightColor"
import type { CharacterSkins } from "../data/skin/SkinSeries"

export const LANGUAGES = ['fr', 'en'] as const
export type Language = (typeof LANGUAGES)[number]

/** Orders of the official puzzles (by number, or by difficulty then number). */
export const OFFICIAL_PUZZLE_SORTS = ['id', 'difficulty'] as const
export type OfficialPuzzleSort = (typeof OFFICIAL_PUZZLE_SORTS)[number]

/** Orders of the community puzzles (each one then falls back on the others). */
export const COMMUNITY_PUZZLE_SORTS = ['difficulty', 'name', 'author'] as const
export type CommunityPuzzleSort = (typeof COMMUNITY_PUZZLE_SORTS)[number]

/** Layout of the history in the shared image (see HistoryImage). */
export const SHARE_ORIENTATIONS = ['horizontal', 'vertical'] as const
export type ShareOrientation = (typeof SHARE_ORIENTATIONS)[number]

/** French if the browser is in French (`fr`, `fr-CA`...), English otherwise. */
export function detectLanguage(): Language {
  const browserLanguage = typeof navigator === 'undefined' ? '' : navigator.language
  return browserLanguage.toLowerCase().startsWith('fr') ? 'fr' : 'en'
}

/** Speeds of the animations, ordered from the slowest to the fastest (1 = normal). */
export const ANIMATION_SPEED_LEVELS: readonly number[] = [0.5, 0.75, 1, 1.5, 2]

/** Whether the system asks for less motion (accessibility setting of the OS). */
function prefersReducedMotion(): boolean {
  return typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches === true
}

export type Settings = {
  showBoardCoordinates: boolean
  /**
   * Animations of the game (moves of the characters, end of the game). Off:
   * every motion is applied at once. `animationSpeed` is kept meanwhile, so
   * that turning them on again gives back the chosen speed.
   */
  animationsEnabled: boolean
  animationSpeed: number
  playableAnimation: boolean
  highlightColor: HighlightColor
  boardBackground: BoardBackground
  language: Language
  /** Alternative appearance of each character (only the non-default choices). */
  characterSkins: CharacterSkins
  /* Saved apart: each list keeps its own order. */
  officialPuzzleSort: OfficialPuzzleSort
  communityPuzzleSort: CommunityPuzzleSort
  /* Last choices made in the share modal. */
  shareOrientation: ShareOrientation
  shareShowPuzzleName: boolean
  shareIncludeLink: boolean
  /** The shared image uses the skins of `characterSkins` (otherwise the default ones). */
  shareUseSkins: boolean
}

export const DEFAULT_SETTINGS: Settings = {
  showBoardCoordinates: false,
  // Only used until the player picks: no animation if the system asks for less motion.
  animationsEnabled: !prefersReducedMotion(),
  animationSpeed: 1,
  playableAnimation: true,
  highlightColor: HighlightColor.Default,
  boardBackground: BoardBackground.Default,
  // Only used until the player picks a language (the saved choice always wins).
  language: detectLanguage(),
  characterSkins: {},
  officialPuzzleSort: 'difficulty',
  communityPuzzleSort: 'difficulty',
  shareOrientation: 'horizontal',
  shareShowPuzzleName: false,
  shareIncludeLink: false,
  // The people who receive the image know the characters by their default pieces.
  shareUseSkins: false,
}

/**
 * `ActionAnimator` works with a multiplier of the durations: slower = bigger.
 * 0 when the animations are off (every duration becomes 0).
 */
export function getAnimationDurationMultiplier(
  { animationsEnabled, animationSpeed }: Pick<Settings, 'animationsEnabled' | 'animationSpeed'>,
): number {
  return animationsEnabled ? 1 / animationSpeed : 0
}

/** Whether a multiplier of the durations (see above) means that the animations are off. */
export function isAnimationDisabled(timeScale: number): boolean {
  return timeScale === 0
}