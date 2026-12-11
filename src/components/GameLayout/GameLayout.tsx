import type { ReactNode } from 'react'
import './GameLayout.css'

type GameLayoutProps = {
  board: ReactNode
  /** Info zone: side panel in landscape, top bar in portrait. */
  info: ReactNode
  toolbar: ReactNode
}

/**
 * Screen layout. Landscape: toolbar | board | info panel. Portrait: info bar /
 * board / toolbar. The board is centered and as big as possible, the bars are
 * anchored to the edges of the screen. The switch is done in CSS only (see
 * GameLayout.css).
 */
export function GameLayout({ board, info, toolbar }: GameLayoutProps) {
  return (
    <div className="game-layout">
      <main className="game-layout__board">{board}</main>
      <div className="game-layout__info">{info}</div>
      <div className="game-layout__toolbar">{toolbar}</div>
    </div>
  )
}
