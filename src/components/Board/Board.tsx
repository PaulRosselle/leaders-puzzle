import { BOARD_CELLS } from '../../data/board/BoardCells'
import type { MarkerData } from '../../data/marker/MarkerData'
import type { PieceData } from '../../data/PieceData'
import { positionKey } from '../../utils/positionKey'
import type { InteractionTarget } from '../../gamelogic/entities/interactions/InteractionTarget'
import { Cell } from '../Cell/Cell'
import { CharacterPiece, type PieceDefeat } from '../CharacterPiece/CharacterPiece'
import { Marker } from '../Marker/Marker'
import './Board.css'
import { PositionLabelMapper } from '../../data/parser/PositionLabelMapper'
import { useMemo, type CSSProperties, type ReactNode } from 'react'
import type { HighlightColor } from '../../data/highlight/HighlightColor'
import type { BoardBackground } from '../../data/board/BoardBackground'
import { BOARD_ASSETS } from '../../data/board/BoardAsset'

type BoardProps = {
  background: BoardBackground
  pieces: PieceData[]
  markers: MarkerData[]
  /** Legal targets of the current request, indexed by positionKey. */
  targetsByPosition: Map<string, InteractionTarget>
  onSelectTarget: (target: InteractionTarget) => void
  /** Called when the click is not caught by a legal target. */
  onCancel: () => void
  /** Called after a long press on a piece. */
  onCharacterLongPress: (piece: PieceData) => void
  showCoordinates: boolean
  highlightColor: HighlightColor
  /** Leader defeated at the end of the game (marked with a skull), if any. */
  defeatedPiece?: (PieceDefeat & { id: string }) | null
  /**
   * Multiplier of the durations (animation speed setting), exposed to the
   * CSS transitions of the board as --animation-time-scale.
   */
  timeScale?: number
  children?: ReactNode
}

export function Board({
  background,
  pieces,
  markers,
  targetsByPosition,
  onSelectTarget,
  onCancel,
  onCharacterLongPress,
  showCoordinates,
  highlightColor,
  defeatedPiece = null,
  timeScale = 1,
  children,
}: BoardProps) {
  const markedPositions = useMemo(
    () => new Set(markers.map((marker) => positionKey(marker.position))),
    [markers],
  )

  return (
    // Legal targets call stopPropagation(), so any click that reaches this
    // handler happened outside of a legal target: it cancels the action.
    <div className="board" onClick={onCancel}>
      <div className="board__stage" style={{ '--animation-time-scale': timeScale } as CSSProperties}>
        {/* The main image of the screen: ahead of the pieces and the preloads. */}
        <img className="board__image" src={BOARD_ASSETS[background]} alt="" fetchPriority="high" />

        {BOARD_CELLS.map((position) => {
          const key = positionKey(position)
          const target = targetsByPosition.get(key)
          const isMarked = markedPositions.has(key)

          return (
            <Cell
              key={key}
              position={position}
              target={target}
              onSelectTarget={onSelectTarget}
              label={showCoordinates && !isMarked ? PositionLabelMapper.toLabel(position) : undefined} 
            />
          )
        })}

        {pieces.map((piece) => {
          return (
            <CharacterPiece
              key={piece.id}
              piece={piece}
              highlightColor={highlightColor}
              target={targetsByPosition.get(positionKey(piece.position))}
              onSelectTarget={onSelectTarget}
              onLongPress={onCharacterLongPress}
              defeat={defeatedPiece?.id === piece.id ? defeatedPiece : undefined}
            />
          )
        })}

        {markers.map((marker) => (
          <Marker key={`${marker.type}:${positionKey(marker.position)}`} marker={marker} />
        ))}

        {children}
      </div>
    </div>
  )
}