import { useMemo } from 'react'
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
export function useBoardView({ context, request, motions, isGameOver, playableAnimation }: BoardViewInput) {
  // The character the player is currently acting with (null if none is selected yet).
  const selectedCharacterId = request?.getContext().getTargetCharacter()?.id ?? null

  // Pieces as displayed: the state of the context, plus the motions already played.
  const pieces = useMemo(() => {
    const basePieces = context
      ? context
          .getCharacterStates()
          .map((state) => createPieceData(state, state.getCharacter().id === selectedCharacterId))
      : []

    const displayedPieces = applyMotions(basePieces, motions)

    // Game over: no character can be played anymore, whatever the final context says.
    if (!isGameOver) return displayedPieces
    return displayedPieces.map((piece) =>
      piece.highlightStatus === HighlightStatus.Disabled
        ? piece
        : { ...piece, highlightStatus: HighlightStatus.Disabled },
    )
  }, [context, motions, selectedCharacterId, isGameOver])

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