import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { ActionAnimator } from '../../animation/ActionAnimator'
import { Board } from '../Board/Board'
import type { PieceData } from '../../data/PieceData'
import { GameLoader } from '../../data/parser/import/GameLoader'
import { useGameController } from '../../hooks/useGameController'
import { useUndoShortcut } from '../../hooks/useUndoShortcut'
import { useGameAssets } from '../../hooks/useGameAssets'
import { Toolbar } from '../Toolbar/Toolbar'
import { GameLayout } from '../GameLayout/GameLayout'
import { InfoPanel } from '../InfoPanel/InfoPanel'
import { useSettings } from '../../settings/useSettings'
import { useLanguageSync } from '../../hooks/useLanguageSync'
import { getAnimationDurationMultiplier } from '../../settings/Settings'
import { CharacterNotification } from '../CharacterNotification/CharacterNotification'
import { useCharacterNotification } from '../../hooks/useCharacterNotification'
import { createNotificationData } from '../../data/CharacterNotificationData'
import { IdentityPanel } from '../IdentityPanel/IdentityPanel'
import { HistoryPanel } from '../HistoryPanel/HistoryPanel'
import { MORE_SHEET_ID } from '../MoreSheet/MoreSheet'
import { Toast } from '../Toast/Toast'
import { useToast } from '../../hooks/useToast'
import { useTranslation } from 'react-i18next'
import { PuzzleLoader } from '../../data/puzzle/PuzzleLoader'
import { PuzzleErrorModal } from '../PuzzleErrorModal/PuzzleErrorModal'
import type { Puzzle } from '../../data/puzzle/Puzzle'
import { getPuzzleObjective } from '../../data/puzzle/PuzzleObjective'
import { useRestartShortcut } from '../../hooks/useRestartShortcut'
import { useBoardView } from '../../hooks/useBoardView'
import { useEndGame } from '../../hooks/useEndGame'
import { usePuzzleProgress } from '../../hooks/usePuzzleProgress'
import { useToolbar } from '../../hooks/useToolbar'
import { PuzzleScreenModals, type Overlay } from './PuzzleScreenModals'
import { EndGameLayer } from './EndGameLayer'

const animator = new ActionAnimator()

export type PuzzleScreenProps = {
  /** Raw puzzle (URL hash without "#"). */
  rawState: string
  onSelectPuzzle: (code: string) => void
  /** The whole game was just cached: it can be played offline. */
  offlineReady: boolean
  /** Called once the message is shown, so that a new screen does not show it again. */
  onOfflineReadyShown: () => void
}

export function PuzzleScreen({ rawState, onSelectPuzzle, offlineReady, onOfflineReadyShown }: PuzzleScreenProps) {
  // The puzzle is checked once per screen, before any game is started.
  const puzzleCheck = useMemo(() => PuzzleLoader.check(rawState), [rawState])
  const createGameHistory = useCallback(
    () => (puzzleCheck.status === 'valid' ? GameLoader.fromRawState(rawState) : null),
    [puzzleCheck, rawState],
  )

  const { settings } = useSettings()
  useLanguageSync()
  const [overlay, setOverlay] = useState<Overlay | null>(null)
  const closeOverlay = useCallback(() => setOverlay(null), [])
  const moreButtonRef = useRef<HTMLButtonElement>(null)
  const { toast, showToast, hideToast } = useToast()
  const { t: tShare } = useTranslation('share')
  const { t: tPwa } = useTranslation('pwa')
  const [puzzleErrorsOpen, setPuzzleErrorsOpen] = useState(puzzleCheck.status === 'invalid')
  const { data: notification, toggle: toggleNotification, hide: hideNotification } = useCharacterNotification()

  // Only once, the first time the service worker has cached everything.
  useEffect(() => {
    if (!offlineReady) return
    showToast(tPwa('offlineReady'))
    onOfflineReadyShown()
  }, [offlineReady, showToast, tPwa, onOfflineReadyShown])

  // Long press on a piece: shows (or hides) the description of its character.
  const handleCharacterLongPress = useCallback(
    (piece: PieceData) => toggleNotification(createNotificationData(piece)),
    [toggleNotification],
  )

  const { context, request, motions, gameResult, puzzle, officialPuzzle, actions, selectTarget, cancel, undo, canUndo, restart, canRestart, restoreToAction } =
    useGameController(createGameHistory, animator)

  const { previous: previousPuzzle, next: followingPuzzle, solved, progress, progressList } = usePuzzleProgress({
    puzzle,
    gameResult,
    officialPuzzleSort: settings.officialPuzzleSort,
    communityPuzzleSort: settings.communityPuzzleSort,
  })
  const selectListedPuzzle = useCallback(
    (selected: Puzzle) => onSelectPuzzle(selected.data),
    [onSelectPuzzle],
  )

  const { actions: toolbarActions, disabled: toolbarDisabled, badges: toolbarBadges } = useToolbar({
    context,
    undo,
    canUndo,
    restart,
    canRestart,
    progress,
    progressList,
    onOpenPuzzles: () => setOverlay('puzzles'),
    onOpenImport: () => setOverlay('import'),
    onOpenSettings: () => setOverlay('settings'),
    onToggleMore: () => setOverlay((current) => (current === 'more' ? null : 'more')),
  })

  useUndoShortcut(canUndo, undo)
  useRestartShortcut(canRestart, restart)

  const timeScale = getAnimationDurationMultiplier(settings.animationSpeed)
  useEffect(() => {
    animator.setSpeedMultiplier(timeScale)
  }, [timeScale])

  const { pieces, targetsByPosition, markers } = useBoardView({
    context,
    request,
    motions,
    isGameOver: gameResult !== null,
    playableAnimation: settings.playableAnimation,
  })

  // Images of the characters of this game: loaded from its start.
  useGameAssets(context)

  const { sequence: endGame, leaderImage, defeatedPiece } = useEndGame({ context, gameResult, timeScale })

  return (
    <>
      <GameLayout
        board={
          <Board
            background={settings.boardBackground}
            pieces={pieces}
            markers={markers}
            targetsByPosition={targetsByPosition}
            onSelectTarget={selectTarget}
            onCancel={cancel}
            onCharacterLongPress={handleCharacterLongPress}
            showCoordinates={settings.showBoardCoordinates}
            highlightColor={settings.highlightColor}
            defeatedPiece={defeatedPiece}
          />
        }
        info={
          <InfoPanel
            identity={
              <IdentityPanel
                puzzle={puzzle}
                objective={getPuzzleObjective(officialPuzzle)}
                solved={solved}
                previous={previousPuzzle}
                next={followingPuzzle}
                onSelectPuzzle={selectListedPuzzle}
                onOpenPuzzles={() => setOverlay('puzzles')}
              />
            }
            history={
              <HistoryPanel
                actions={actions}
                orientation="vertical"
                onRestore={restoreToAction}
                onShare={() => setOverlay('share')}
              />
            }
            onRestart={restart}
            onUndo={undo}
            canRestart={canRestart}
            canUndo={canUndo}
          />
        }
        toolbar={
          <Toolbar
            actions={toolbarActions}
            disabled={toolbarDisabled}
            badges={toolbarBadges}
            more={{ sheetId: MORE_SHEET_ID, open: overlay === 'more', buttonRef: moreButtonRef }}
          />
        }
      />
      <CharacterNotification data={notification} onClose={hideNotification} />
      <PuzzleScreenModals
        overlay={overlay}
        onOpen={setOverlay}
        onClose={closeOverlay}
        puzzle={puzzle}
        actions={actions}
        onRestoreToAction={restoreToAction}
        onSelectPuzzle={onSelectPuzzle}
        onShareDone={(outcome) => showToast(tShare(`toast.${outcome}`))}
        toolbarActions={toolbarActions}
        toolbarDisabled={toolbarDisabled}
        moreButtonRef={moreButtonRef}
      />
      <Toast toast={toast} onHidden={hideToast} />
      {puzzleCheck.status === 'invalid' && puzzleErrorsOpen && (
        <PuzzleErrorModal errors={puzzleCheck.errors} onClose={() => setPuzzleErrorsOpen(false)} />
      )}
      <EndGameLayer
        gameResult={gameResult}
        sequence={endGame}
        leaderImage={leaderImage}
        progress={puzzle !== null ? progress : null}
        timeScale={timeScale}
        nextPuzzle={followingPuzzle}
        onSelectPuzzle={onSelectPuzzle}
        onOpenPuzzles={() => setOverlay('puzzles')}
        onRetry={restart}
      />
    </>
  )
}