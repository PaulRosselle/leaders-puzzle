import { useCallback, useEffect, useState } from 'react'
import { GameUrlReader } from '../data/parser/import/GameUrlReader'
import { getLatestPuzzle } from '../data/puzzle/OfficialPuzzle'

function readInitialRawState(): string {
  const rawState = GameUrlReader.getRawState()
  if (rawState !== null) return rawState
  const { data } = getLatestPuzzle()
  history.replaceState(null, '', data)
  return data.slice(1)
}

export function useCurrentPuzzle() {
  const [selection, setSelection] = useState(() => ({ rawState: readInitialRawState(), attempt: 0 }))

  const selectPuzzle = useCallback((code: string) => {
    const rawState = code.startsWith('#') ? code.slice(1) : code
    history.replaceState(null, '', `#${rawState}`)
    setSelection((prev) => ({ rawState, attempt: prev.attempt + 1 }))
  }, [])

  useEffect(() => {
    const onHashChange = () => {
      const rawState = GameUrlReader.getRawState()
      if (rawState === null) return
      setSelection((prev) => (rawState === prev.rawState ? prev : { rawState, attempt: prev.attempt + 1 }))
    }
    window.addEventListener('hashchange', onHashChange)
    return () => window.removeEventListener('hashchange', onHashChange)
  }, [])

  return { ...selection, selectPuzzle }
}