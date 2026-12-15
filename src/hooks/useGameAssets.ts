import { useEffect, useMemo } from 'react'
import { getPieceSource } from '../data/asset/CharacterAsset'
import { getPortraitSource } from '../data/asset/PortraitAsset'
import type { Character } from '../gamelogic/entities/core/Character'
import type { GameContext } from '../gamelogic/entities/states/GameContext'
import { CharacterType } from '../gamelogic/enums/CharacterType'
import { Team } from '../gamelogic/enums/Team'
import { requestImage } from '../utils/imageCache'
import { preloadImages } from '../utils/preloadImages'
import { useCharacterSkin } from '../settings/useCharacterSkin'

type Piece = { readonly characterType: CharacterType; readonly team: Team }

/**
 * Characters that can appear during the game without being on the board at
 * its start: the Shaman turns any non-leader character, of either team, into
 * a Frog.
 */
function appearingPieces(characterType: CharacterType): readonly Piece[] {
  if (characterType === CharacterType.Shaman) {
    return [
      { characterType: CharacterType.Frog, team: Team.White },
      { characterType: CharacterType.Frog, team: Team.Black },
    ]
  }
  return []
}

/** Pieces of the game: on the board, behind a transformation, or that can appear. */
function collectPieces(context: GameContext | null): Piece[] {
  if (context === null) return []

  const pieces: Piece[] = []
  const add = (character: Character | null) => {
    if (character === null) return
    pieces.push(character, ...appearingPieces(character.characterType))
  }
  for (const state of context.getCharacterStates()) {
    add(state.getCharacter())
    add(state.getTransformedCharacter())
  }
  return pieces
}

/**
 * Images of the characters of the current game, instead of those of every
 * character:
 *  - the pieces (board, history, shared image), right away: needed for sure;
 *  - the portraits (long press), when the browser is idle: they may never be
 *    shown.
 * Everything stays in the session cache (see imageCache): a restart, an undo
 * or another puzzle with the same characters loads nothing again.
 * Follows the skins chosen in the settings.
 */
export function useGameAssets(context: GameContext | null): void {
  const skinOf = useCharacterSkin()
  // Stable key: the context changes at every move, the characters rarely.
  const key = useMemo(() => {
    const pieces = new Set<string>()
    const portraits = new Set<string>()
    for (const { characterType, team } of collectPieces(context)) {
      const skin = skinOf(characterType)
      pieces.add(getPieceSource(team, characterType, skin))
      const portrait = getPortraitSource(characterType, skin)
      if (portrait !== undefined) portraits.add(portrait)
    }
    return JSON.stringify([[...pieces].sort(), [...portraits].sort()])
  }, [context, skinOf])

  useEffect(() => {
    const [pieces, portraits] = JSON.parse(key) as [string[], string[]]
    for (const url of pieces) void requestImage(url)
    preloadImages([portraits])
  }, [key])
}
