import { useLayoutEffect, useRef, type ReactNode } from 'react'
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
  const layoutRef = useRef<HTMLDivElement>(null)
  const infoRef = useRef<HTMLDivElement>(null)

  // In portrait, the height of the top bar depends on its content (texts,
  // line breaks, language): it is measured so that the board leaves it room.
  useLayoutEffect(() => {
    const layout = layoutRef.current
    const bar = infoRef.current?.firstElementChild
    if (!layout || !bar) return

    const observer = new ResizeObserver(() => {
      layout.style.setProperty('--info-bar-height', `${bar.getBoundingClientRect().height}px`)
    })
    observer.observe(bar)
    return () => observer.disconnect()
  }, [])

  return (
    <div ref={layoutRef} className="game-layout">
      <main className="game-layout__board">{board}</main>
      <div ref={infoRef} className="game-layout__info">{info}</div>
      <div className="game-layout__toolbar">{toolbar}</div>
    </div>
  )
}
