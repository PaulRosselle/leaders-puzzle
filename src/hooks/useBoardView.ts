import { useMemo, useState } from 'react'
import { createMarkers } from '../data/asset/MarkerAsset'
import { HighlightStatus } from '../data/highlight/HighlightStatus'
import { createPieceData, type PieceData } from '../data/PieceData'
import type { ActionMotion } from '../gamelogic/entities/actions/ActionMotion'
import type { InteractionRequest } from '../gamelogic/entities/interactions/InteractionRequest'
import type { InteractionTarget } from '../gamelogic/entities/interactions/InteractionTarget'
import type { GameContext } from '../gamelogic/entities/states/GameContext'
import { applyMotions } from '../utils/applyMotions'
import { positionKey } from '../utils/positionKey'
import { usePlayableShine } from './usePlayableShine'

type BoardViewInput = {
  context: GameContext | null
  request: InteractionRequest | null
  /** Motions already played on top of the context. */
  motions: readonly ActionMotion[]
  /**
   * Context once the action being animated is done, if known. A piece
   * that is not playable anymore in it loses its highlight right away
   * (it never gains one: new highlights come with the next context).
   */
  contextAfterAction: GameContext | null
  /** The current request is answered automatically: no piece can be interacted with. */
  autoPlaying: boolean
  /** Game over: no character can be played anymore. */
  isGameOver: boolean
  /** Setting "playable animation": shine on the characters that can be played. */
  playableAnimation: boolean
}

function compareForShine(a: PieceData, b: PieceData): number {
  return a.position.getQ() - b.position.getQ() || a.position.getR() - b.position.getR()
}

/**
 * What the board displays, from the state of the game: pieces, legal targets
 * and markers. Also runs the shine on the characters that can be played.
 */
export function useBoardView({
  context,
  request,
  motions,
  contextAfterAction,
  autoPlaying,
  isGameOver,
  playableAnimation,
}: BoardViewInput) {
  // The character the player is currently acting with (null if none is selected yet).
  const requestedCharacterId = request?.getContext().getTargetCharacter()?.id ?? null

  // While the engine is busy (no request, e.g. during an animation), the last
  // selection is kept: the selected piece goes on turning instead of stopping
  // abruptly when the request is cleared. If the action makes it unplayable,
  // its highlight fades out while still turning. Adjusting state during render.
  const [busySelectedCharacterId, setBusySelectedCharacterId] = useState<string | null>(null)
  if (request !== null && busySelectedCharacterId !== requestedCharacterId) {
    setBusySelectedCharacterId(requestedCharacterId)
  }
  const selectedCharacterId = request !== null ? requestedCharacterId : busySelectedCharacterId

  // Pieces as displayed: the state of the context, plus the motions already played.
  const pieces = useMemo(() => {
    const basePieces = context
      ? context
          .getCharacterStates()
          .map((state) => createPieceData(state, state.getCharacter().id === selectedCharacterId))
      : []

    const displayedPieces = applyMotions(basePieces, motions)

    // Ids of the pieces still playable once the action is done (null: unknown).
    const playableAfterAction = contextAfterAction
      ? new Set(
          contextAfterAction
            .getCharacterStates()
            .filter((state) => state.isPlayable())
            .map((state) => state.getCharacter().id),
        )
      : null

    // No highlight when no character can be interacted with: game over
    // (whatever the final context says), automatic play, or a character
    // that the action being animated makes unplayable.
    const isHighlightLost = (piece: PieceData): boolean =>
      isGameOver || autoPlaying || (playableAfterAction !== null && !playableAfterAction.has(piece.id))

    return displayedPieces.map((piece) =>
      piece.highlightStatus !== HighlightStatus.Disabled && isHighlightLost(piece)
        ? { ...piece, highlightStatus: HighlightStatus.Disabled }
        : piece,
    )
  }, [context, motions, contextAfterAction, autoPlaying, selectedCharacterId, isGameOver])

  const shineIds = useMemo(
    () =>
      pieces
        .filter((piece) => piece.highlightStatus !== HighlightStatus.Disabled)
        .sort(compareForShine)
        .map((piece) => piece.id),
    [pieces],
  )
  usePlayableShine(request, shineIds, playableAnimation)

  const targetsByPosition = useMemo(() => {
    const map = new Map<string, InteractionTarget>()
    for (const target of request?.getLegalTargets() ?? []) {
      map.set(positionKey(target.getChosenPosition()), target)
    }
    return map
  }, [request])

  // Markers use the displayed pieces (not the context) to find where the
  // moving character stands.
  const markers = useMemo(() => createMarkers(request, pieces), [request, pieces])

  return { pieces, targetsByPosition, markers }
}