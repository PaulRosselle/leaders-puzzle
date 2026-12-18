import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { ActionAnimator } from './animation/ActionAnimator'
import { Board } from './components/Board/Board'
import { applyMotions } from './utils/applyMotions'
import { createMarkers } from './data/asset/MarkerAsset'
import { createPieceData, type PieceData } from './data/PieceData'
import { GameLoader } from './data/parser/import/GameLoader'
import type { InteractionTarget } from './gamelogic/entities/interactions/InteractionTarget'
import { useGameController } from './hooks/useGameController'
import { useUndoShortcut } from './hooks/useUndoShortcut'
import { positionKey } from './utils/positionKey'
import { usePlayableShine } from './hooks/usePlayableShine'
import { HighlightStatus } from './data/highlight/HighlightStatus'
import { EndGameModal } from './components/EndGameModal/EndGameModal'
import { EndGameSkipLayer } from './components/EndGameModal/EndGameSkipLayer'
import { useEndGameSequence } from './hooks/useEndGameSequence'
import { useEndGameAssets } from './hooks/useEndGameAssets'
import { useGameAssets } from './hooks/useGameAssets'
import { findDefeatedLeaderId } from './utils/findDefeatedLeader'
import { useMediaQuery } from './hooks/useMediaQuery'
import { Toolbar } from './components/Toolbar/Toolbar'
import type { ToolbarBadge } from './components/Toolbar/ToolbarButton'
import { GameLayout } from './components/GameLayout/GameLayout'
import { InfoPanel } from './components/InfoPanel/InfoPanel'
import { openInEditor } from './utils/openInEditor'
import { ImportModal } from './components/ImportModal/ImportModal'
import { useSettings } from './settings/useSettings'
import { useLanguageSync } from './hooks/useLanguageSync'
import { getAnimationDurationMultiplier } from './settings/Settings'
import { SettingsModal } from './components/SettingsModal/SettingsModal'
import { CharacterNotification } from './components/CharacterNotification/CharacterNotification'
import { useCharacterNotification } from './hooks/useCharacterNotification'
import { createNotificationData } from './data/CharacterNotificationData'
import { PuzzlesModal } from './components/PuzzlesModal/PuzzlesModal'
import { IdentityPanel } from './components/IdentityPanel/IdentityPanel'
import { HistoryPanel } from './components/HistoryPanel/HistoryPanel'
import { ShareModal } from './components/ShareModal/ShareModal'
import { MORE_SHEET_ID, MoreSheet } from './components/MoreSheet/MoreSheet'
import type { ToolbarItem, ToolbarItemId } from './data/ToolbarItems'
import { Toast } from './components/Toast/Toast'
import { useToast } from './hooks/useToast'
import { useTranslation } from 'react-i18next'
import { findPlayerLeader } from './utils/findPlayerLeader'
import { PuzzleLoader } from './data/puzzle/PuzzleLoader'
import { PuzzleErrorModal } from './components/PuzzleErrorModal/PuzzleErrorModal'
import { getAdjacentPuzzle, type Puzzle } from './data/puzzle/Puzzle'
import { getPuzzleObjective } from './data/puzzle/PuzzleObjective'
import { countCompletedPuzzles, loadCompletedPuzzles } from './data/puzzle/CompletedPuzzles'
import { useRestartShortcut } from './hooks/useRestartShortcut'
import { useCurrentPuzzle } from './hooks/useCurrentPuzzle'
import { useRegisterSW } from 'virtual:pwa-register/react'

const animator = new ActionAnimator()

function compareForShine(a: PieceData, b: PieceData): number {
  return a.position.getQ() - b.position.getQ() || a.position.getR() - b.position.getR()
}

/**
 * Chooses the puzzle to play. The screen is remounted (`key`) on every
 * selection, so everything tied to the previous game (game controller, modals,
 * notification, board DOM and its running animations) is reset without a reload.
 */
export default function App() {
  const { rawState, attempt, selectPuzzle } = useCurrentPuzzle()

  // Registers the service worker, here and not in PuzzleScreen: App is never
  // remounted. `immediate: false`: registered on the `load` event, so the
  // precache never competes with the first screen (board, pieces).
  const {
    offlineReady: [offlineReady, setOfflineReady],
  } = useRegisterSW({ immediate: false })
  const offlineReadyShown = useCallback(() => setOfflineReady(false), [setOfflineReady])

  return (
    <PuzzleScreen
      key={attempt}
      rawState={rawState}
      onSelectPuzzle={selectPuzzle}
      offlineReady={offlineReady}
      onOfflineReadyShown={offlineReadyShown}
    />
  )
}

type PuzzleScreenProps = {
  /** Raw puzzle (URL hash without "#"). */
  rawState: string
  onSelectPuzzle: (code: string) => void
  /** The whole game was just cached: it can be played offline. */
  offlineReady: boolean
  /** Called once the message is shown, so that a new screen does not show it again. */
  onOfflineReadyShown: () => void
}

function PuzzleScreen({ rawState, onSelectPuzzle, offlineReady, onOfflineReadyShown }: PuzzleScreenProps) {
  // The puzzle is checked once per screen, before any game is started.
  const puzzleCheck = useMemo(() => PuzzleLoader.check(rawState), [rawState])
  const createGameHistory = useCallback(
    () => (puzzleCheck.status === 'valid' ? GameLoader.fromRawState(rawState) : null),
    [puzzleCheck, rawState],
  )

  const [importOpen, setImportOpen] = useState(false)
  const { settings } = useSettings()
  useLanguageSync()
  const [settingsOpen, setSettingsOpen] = useState(false)
  const [puzzlesOpen, setPuzzlesOpen] = useState(false)
  const [shareOpen, setShareOpen] = useState(false)
  const [moreOpen, setMoreOpen] = useState(false)
  const [customName, setCustomName] = useState('')
  const moreButtonRef = useRef<HTMLButtonElement>(null)
  const { toast, showToast, hideToast } = useToast()
  const { t: tShare } = useTranslation('share')
  const { t: tPuzzles } = useTranslation('puzzles')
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

  // Navigation inside the list of the current puzzle (official or community),
  // in the order chosen for that list (see getPuzzleSequence).
  const { officialPuzzleSort, communityPuzzleSort } = settings

  // Arrows of the identity panel and "next puzzle" of the end of game modal:
  // same order as the list, no loop (nothing after the last one).
  const previousPuzzle = useMemo(
    () => (puzzle ? getAdjacentPuzzle(puzzle, { officialPuzzleSort, communityPuzzleSort }, -1) : null),
    [puzzle, officialPuzzleSort, communityPuzzleSort],
  )
  const followingPuzzle = useMemo(
    () => (puzzle ? getAdjacentPuzzle(puzzle, { officialPuzzleSort, communityPuzzleSort }, 1) : null),
    [puzzle, officialPuzzleSort, communityPuzzleSort],
  )
  const selectListedPuzzle = useCallback(
    (selected: Puzzle) => onSelectPuzzle(selected.data),
    [onSelectPuzzle],
  )

  // Won now, or in a previous game (saved in the storage). With the progress
  // of the list of the current puzzle (the official one for a custom puzzle),
  // for the badge of the "puzzles" button: both are read again after a win.
  const progressList = puzzle?.kind ?? 'official'
  const { solved, progress } = useMemo(() => {
    const completed = loadCompletedPuzzles()
    return {
      solved: puzzle !== null && (gameResult?.playerWon === true || completed.has(puzzle)),
      progress: countCompletedPuzzles(progressList, completed),
    }
  }, [puzzle, progressList, gameResult])

  const toolbarBadges: Partial<Record<ToolbarItemId, ToolbarBadge>> = {
    grid: {
      text: `${progress.completed}/${progress.total}`,
      label: tPuzzles('progress', { completed: progress.completed, total: progress.total }),
      // The badge alone does not say which list it counts, nor that it counts the puzzles solved.
      hint: tPuzzles('listProgress', {
        list: tPuzzles(`tabs.${progressList}`),
        completed: progress.completed,
        total: progress.total,
      }),
    },
  }

  const toolbarActions: Partial<Record<ToolbarItemId, () => void>> = {
    undo,
    restart,
    edit: () => { if (context) openInEditor(context) },
    grid: () => setPuzzlesOpen(true),
    import: () => setImportOpen(true),
    settings: () => setSettingsOpen(true),
    more: () => setMoreOpen((open) => !open),
  }
  const toolbarDisabled: Partial<Record<ToolbarItemId, boolean>> = {
    undo: !canUndo,
    restart: !canRestart,
    edit: context === null,
  }

  const closeMore = useCallback(() => setMoreOpen(false), [])

  /**
   * Everything done from the "more" sheet closes it first: going back in the
   * history is destructive, and a modal replaces the sheet. The focus goes back
   * to the "more" button first, so that a modal gives it back there when closed.
   */
  const runFromMore = (run: () => void) => {
    moreButtonRef.current?.focus()
    setMoreOpen(false)
    run()
  }

  useUndoShortcut(canUndo, undo)
  useRestartShortcut(canRestart, restart)

  // The character the player is currently acting with (null if none is selected yet).
  const selectedCharacterId = request?.getContext().getTargetCharacter()?.id ?? null

  // Pieces as displayed: the state of the context, plus the motions already played.
  const isGameOver = gameResult !== null;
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
  }, [context, motions, selectedCharacterId])

  const shineIds = useMemo(
    () =>
      pieces
        .filter((piece) => piece.highlightStatus !== HighlightStatus.Disabled)
        .sort(compareForShine)
        .map((piece) => piece.id),
    [pieces],
  )

  useEffect(() => {
    animator.setSpeedMultiplier(getAnimationDurationMultiplier(settings.animationSpeed))
  }, [settings.animationSpeed])
  usePlayableShine(request, shineIds, settings.playableAnimation)

  const targetsByPosition = useMemo(() => {
    const map = new Map<string, InteractionTarget>()
    for (const target of request?.getLegalTargets() ?? []) {
      map.set(positionKey(target.getChosenPosition()), target)
    }
    return map
  }, [request])

  // Markers now use the displayed pieces (not the context) to find where the
  // moving character stands.
  const markers = useMemo(() => createMarkers(request, pieces), [request, pieces])

  // End of the game: the final position with the mark on the defeated leader
  // (beat), then the modal. A new result (undo, restart) starts it again.
  const timeScale = getAnimationDurationMultiplier(settings.animationSpeed)
  const reducedMotion = useMediaQuery('(prefers-reduced-motion: reduce)')
  // Images of the characters of this game, the end of game illustration
  // included: loaded from the start of the game, so the modal never waits.
  useGameAssets(context)
  const playerLeader = useMemo(() => findPlayerLeader(context), [context])
  const endGameAssets = useEndGameAssets(playerLeader)
  const endGame = useEndGameSequence(gameResult, { timeScale, reducedMotion, ready: endGameAssets.ready })

  // Leader of the losing team, marked with a skull (special victories included).
  const defeatedPiece = useMemo(() => {
    if (gameResult === null) return null
    const id = findDefeatedLeaderId(context, gameResult.playerWon)
    return id === null ? null : { id, tone: gameResult.playerWon ? 'victory' as const : 'defeat' as const, timeScale }
  }, [context, gameResult, timeScale])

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
                onOpenPuzzles={() => setPuzzlesOpen(true)}
              />
            }
            history={
              <HistoryPanel
                actions={actions}
                orientation="vertical"
                onRestore={restoreToAction}
                onShare={() => setShareOpen(true)}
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
            more={{ sheetId: MORE_SHEET_ID, open: moreOpen, buttonRef: moreButtonRef }}
          />
        }
      />
      <CharacterNotification data={notification} onClose={hideNotification} />
      {importOpen && (
        <ImportModal onSubmit={onSelectPuzzle} onClose={() => setImportOpen(false)} />
      )}
      {puzzlesOpen && (
        <PuzzlesModal
          currentPuzzle={puzzle}
          onSelect={onSelectPuzzle}
          onClose={() => setPuzzlesOpen(false)}
        />
      )}
      {settingsOpen && <SettingsModal onClose={() => setSettingsOpen(false)} />}
      {shareOpen && (
        <ShareModal
          actions={actions}
          puzzle={puzzle}
          customName={customName}
          onCustomNameChange={setCustomName}
          onClose={() => setShareOpen(false)}
          onDone={(outcome) => showToast(tShare(`toast.${outcome}`))}
        />
      )}
      {moreOpen && (
        <MoreSheet
          actions={actions}
          disabled={toolbarDisabled}
          onClose={closeMore}
          onSelectItem={(item: ToolbarItem) => runFromMore(() => toolbarActions[item.id]?.())}
          onRestore={(index) => runFromMore(() => restoreToAction(index))}
          onShare={() => runFromMore(() => setShareOpen(true))}
        />
      )}
      <Toast toast={toast} onHidden={hideToast} />
      {puzzleCheck.status === 'invalid' && puzzleErrorsOpen && (
        <PuzzleErrorModal errors={puzzleCheck.errors} onClose={() => setPuzzleErrorsOpen(false)} />
      )}
      {(endGame.phase === 'beat' || endGame.phase === 'waiting') && <EndGameSkipLayer onSkip={endGame.skip} />}
      {gameResult !== null && endGame.phase === 'panel' && (
        <EndGameModal
          playerWon={gameResult.playerWon}
          // Opened without waiting any longer: no illustration rather than a late one.
          leaderImage={endGameAssets.ready ? endGameAssets.leaderImage : undefined}
          progress={gameResult.playerWon && puzzle !== null ? progress : null}
          timeScale={timeScale}
          onNextPuzzle={gameResult.playerWon && followingPuzzle ? () => onSelectPuzzle(followingPuzzle.data) : undefined}
          // Opened once the modal is gone, so that the list gives the focus back to the board.
          onAllPuzzles={() => window.setTimeout(() => setPuzzlesOpen(true))}
          onRetry={gameResult.playerWon ? undefined : restart}
          onClosed={endGame.dismiss}
        />
      )}
    </>
  )
}