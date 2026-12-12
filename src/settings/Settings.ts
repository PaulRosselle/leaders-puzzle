import { BoardBackground } from "../data/board/BoardBackground"
import { HighlightColor } from "../data/highlight/HighlightColor"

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

export type Settings = {
  showBoardCoordinates: boolean
  animationSpeed: number
  playableAnimation: boolean
  highlightColor: HighlightColor
  boardBackground: BoardBackground
  language: Language
  /* Saved apart: each list keeps its own order. */
  officialPuzzleSort: OfficialPuzzleSort
  communityPuzzleSort: CommunityPuzzleSort
  /* Last choices made in the share modal. */
  shareOrientation: ShareOrientation
  shareShowPuzzleName: boolean
  shareIncludeLink: boolean
}

export const DEFAULT_SETTINGS: Settings = {
  showBoardCoordinates: false,
  animationSpeed: 1,
  playableAnimation: true,
  highlightColor: HighlightColor.Default,
  boardBackground: BoardBackground.Default,
  // Only used until the player picks a language (the saved choice always wins).
  language: detectLanguage(),
  officialPuzzleSort: 'difficulty',
  communityPuzzleSort: 'difficulty',
  shareOrientation: 'horizontal',
  shareShowPuzzleName: false,
  shareIncludeLink: false,
}

/** `ActionAnimator` works with a multiplier of the durations: slower = bigger. */
export function getAnimationDurationMultiplier(animationSpeed: number): number {
  return 1 / animationSpeed
}