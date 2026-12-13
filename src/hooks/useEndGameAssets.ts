import { useEffect, useState } from 'react'
import { END_GAME_LEADERS } from '../data/asset/EndGameAsset'
import type { CharacterType } from '../gamelogic/enums/CharacterType'
import { isImageReady, requestImage } from '../utils/imageCache'

export type EndGameAssets = {
  /** Illustration of the leader (undefined if it has none). */
  readonly leaderImage: string | undefined
  /**
   * Nothing left to wait for: the illustration is decoded, or there is none.
   * The modal can open without anything appearing late.
   */
  readonly ready: boolean
}

/**
 * Loads the illustration of the end of game modal as soon as the leader of the
 * player is known (start of the game): the same image serves a win and a
 * defeat. Low priority, so the board is not slowed down. Kept for the whole
 * session (see imageCache): restarting or undoing never loads it again.
 */
export function useEndGameAssets(leader: CharacterType | null): EndGameAssets {
  const leaderImage = leader !== null ? END_GAME_LEADERS[leader] : undefined
  // Only used to render again once the image is decoded.
  const [, setDecoded] = useState<string | null>(null)

  useEffect(() => {
    if (leaderImage === undefined || isImageReady(leaderImage)) return
    let active = true
    void requestImage(leaderImage, 'low').then((ok) => {
      if (active && ok) setDecoded(leaderImage)
    })
    return () => {
      active = false
    }
  }, [leaderImage])

  return { leaderImage, ready: leaderImage === undefined || isImageReady(leaderImage) }
}
