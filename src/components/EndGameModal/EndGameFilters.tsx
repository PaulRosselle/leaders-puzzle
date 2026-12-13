import { EndGameType } from '../../data/asset/EndGameAsset'

/**
 * Colors of the leader illustration (in shades of gray), for each result:
 * each level of gray becomes a color (gradient map), from the shadows (first
 * value) to the lights (last value). Fitted on the colored illustrations of
 * the artist: gold to vermilion for a win, red for a defeat.
 */
const TINTS: Record<EndGameType, { r: string; g: string; b: string }> = {
  [EndGameType.Victory]: {
    r: '0.113 0.174 0.227 0.311 0.43 0.555 0.689 0.748 0.792 0.83 0.864 0.865 0.872 0.866 0.869 0.964 1',
    g: '0 0.025 0.079 0.128 0.167 0.205 0.24 0.32 0.409 0.5 0.59 0.693 0.768 0.862 0.968 0.967 0.98',
    b: '0 0.024 0.101 0.175 0.212 0.233 0.252 0.233 0.209 0.188 0.183 0.201 0.34 0.423 0.405 0.688 0.824',
  },
  [EndGameType.Defeat]: {
    r: '0.122 0.103 0.099 0.172 0.241 0.312 0.377 0.449 0.522 0.59 0.656 0.706 0.749 0.799 0.841 0.86 0.814',
    g: '0.013 0.036 0.057 0.081 0.098 0.113 0.131 0.15 0.168 0.185 0.2 0.209 0.215 0.222 0.229 0.244 0.313',
    b: '0.007 0.036 0.077 0.144 0.147 0.151 0.158 0.171 0.179 0.189 0.202 0.208 0.216 0.223 0.231 0.249 0.314',
  },
}

/** Id of the filter, used by EndGameModal.css: `filter: url(#<id>)`. */
export const END_GAME_TINT_IDS: Record<EndGameType, string> = {
  [EndGameType.Victory]: 'end-game-tint-victory',
  [EndGameType.Defeat]: 'end-game-tint-defeat',
}

/**
 * SVG filters of the modal, referenced by its CSS. Not `display: none`: some
 * browsers would then ignore the filters.
 */
export function EndGameFilters() {
  return (
    <svg className="end-game__filters" width="0" height="0" aria-hidden="true" focusable="false">
      {[EndGameType.Victory, EndGameType.Defeat].map((type) => (
        // sRGB: the values are those of the images, not of the linear light.
        <filter key={type} id={END_GAME_TINT_IDS[type]} colorInterpolationFilters="sRGB">
          <feComponentTransfer>
            <feFuncR type="table" tableValues={TINTS[type].r} />
            <feFuncG type="table" tableValues={TINTS[type].g} />
            <feFuncB type="table" tableValues={TINTS[type].b} />
          </feComponentTransfer>
        </filter>
      ))}
    </svg>
  )
}
