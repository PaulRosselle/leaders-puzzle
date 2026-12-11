import { useLayoutEffect, useRef, type ReactNode } from 'react'
import { useUiScale } from '../../hooks/useUiScale'
import './GameLayout.css'

type GameLayoutProps = {
  board: ReactNode
  /** Info zone: side panel in landscape, top bar in portrait. */
  info: ReactNode
  toolbar: ReactNode
}

/**
 * Screen layout. Landscape: toolbar | board | info panel. Portrait: info bar /
 * board / toolbar. The board is as big as possible and centered in the space
 * left between the two bars, which are anchored to the edges of the screen.
 * The switch is done in CSS only (see GameLayout.css).
 */
export function GameLayout({ board, info, toolbar }: GameLayoutProps) {
  // Past a certain zoom, the bars stop growing (see useUiScale).
  useUiScale()

  const layoutRef = useRef<HTMLDivElement>(null)
  const infoRef = useRef<HTMLDivElement>(null)
  const toolbarRef = useRef<HTMLDivElement>(null)

  // The real size of the bars depends on their content (texts, labels shown
  // or not, language): it is measured so that the board is centered in the
  // space really left between them. In portrait, the height of the top bar
  // is also used by the grid so that the board leaves it room.
  useLayoutEffect(() => {
    const layout = layoutRef.current
    const infoBar = infoRef.current?.firstElementChild
    const toolbarBar = toolbarRef.current?.firstElementChild
    if (!layout || !infoBar || !toolbarBar) return

    const measure = () => {
      const infoRect = infoBar.getBoundingClientRect()
      const toolbarRect = toolbarBar.getBoundingClientRect()
      layout.style.setProperty('--info-bar-height', `${infoRect.height}px`)
      layout.style.setProperty('--info-width', `${infoRect.width}px`)
      layout.style.setProperty('--info-height', `${infoRect.height}px`)
      layout.style.setProperty('--toolbar-width', `${toolbarRect.width}px`)
      layout.style.setProperty('--toolbar-height', `${toolbarRect.height}px`)
    }

    const observer = new ResizeObserver(measure)
    observer.observe(infoBar)
    observer.observe(toolbarBar)
    return () => observer.disconnect()
  }, [])

  return (
    <div ref={layoutRef} className="game-layout">
      <main className="game-layout__board">{board}</main>
      <div ref={infoRef} className="game-layout__info">{info}</div>
      <div ref={toolbarRef} className="game-layout__toolbar">{toolbar}</div>
    </div>
  )
}