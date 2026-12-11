import { useEffect, useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import copyIcon from '../../assets/icons/copy.svg'
import shareIcon from '../../assets/icons/share.svg'
import { createHistoryImage } from '../../data/history/HistoryImage'
import { canShareFiles, copyImage, shareImage } from '../../data/history/shareImage'
import type { OfficialPuzzle } from '../../data/puzzle/OfficialPuzzle'
import type { Action } from '../../gamelogic/entities/actions/Action'
import { SHARE_ORIENTATIONS, type ShareOrientation } from '../../settings/Settings'
import { useSettings } from '../../settings/useSettings'
import { SegmentedControl, type SegmentedOption } from '../controls/SegmentedControl'
import { Modal } from '../Modal/Modal'
import { ToolbarIcon } from '../Toolbar/ToolbarIcon'
import './ShareModal.css'

type ShareModalProps = {
  actions: readonly Action[]
  /** `null` for a custom puzzle. */
  puzzle: OfficialPuzzle | null
  onClose: () => void
  /** Result to confirm with a toast (not called when the player cancels the share sheet). */
  onDone: (outcome: 'copied' | 'downloaded' | 'shared' | 'shareFailed') => void
}

type PreparedImage = { blob: Blob; url: string }

/**
 * Preview of the image of the history, with its options. The image is
 * generated as soon as the modal opens (and again when an option changes):
 * the buttons then use it at once, which Safari requires.
 *
 * Two explicit buttons: "Copy" puts the image itself in the clipboard (to
 * paste it in a conversation), "Share" opens the share sheet of the system
 * (only where the browser can share files).
 */
export function ShareModal({ actions, puzzle, onClose, onDone }: ShareModalProps) {
  const { t } = useTranslation('share')
  const { t: tIdentity } = useTranslation('identity')
  const { settings, updateSettings } = useSettings()
  const { shareOrientation, shareShowPuzzleName, shareIncludeLink } = settings

  const [image, setImage] = useState<PreparedImage | null>(null)
  const [failed, setFailed] = useState(false)
  const [busy, setBusy] = useState(false)
  const [shareAvailable] = useState(canShareFiles)

  const puzzleName = puzzle ? tIdentity('number', { id: puzzle.id }) : tIdentity('custom')
  const fileName = puzzle ? `leaders-puzzle-${puzzle.id}.png` : 'leaders-puzzle.png'

  const orientationOptions: readonly SegmentedOption<ShareOrientation>[] = useMemo(
    () => SHARE_ORIENTATIONS.map((value) => ({ value, label: t(`orientation.${value}`) })),
    [t],
  )

  // The previous image stays shown until the new one is ready.
  useEffect(() => {
    let active = true
    setFailed(false)

    createHistoryImage(actions, {
      orientation: shareOrientation,
      title: shareShowPuzzleName ? puzzleName : null,
    })
      .then((blob) => {
        if (active) setImage({ blob, url: URL.createObjectURL(blob) })
      })
      .catch((error) => {
        console.error('History image error', error)
        if (active) setFailed(true)
      })

    return () => {
      active = false
    }
  }, [actions, shareOrientation, shareShowPuzzleName, puzzleName])

  // Each image is released once replaced (or when the modal closes).
  useEffect(() => {
    if (image === null) return
    return () => URL.revokeObjectURL(image.url)
  }, [image])

  // Both called at once, without waiting for anything (see shareImage.ts).
  const handleCopy = () => {
    if (image === null || busy) return
    setBusy(true)

    copyImage(image.blob, fileName)
      .then((outcome) => {
        onDone(outcome)
        onClose()
      })
      .finally(() => setBusy(false))
  }

  const handleShare = () => {
    if (image === null || busy) return
    setBusy(true)

    shareImage(image.blob, fileName, {
      title: t('shareTitle', { name: puzzleName }),
      text: shareIncludeLink ? window.location.href : undefined,
    })
      .then((outcome) => {
        if (outcome === 'cancelled') return // The modal stays open.
        if (outcome === 'failed') {
          onDone('shareFailed') // The player can still copy the image.
          return
        }
        onDone(outcome)
        onClose()
      })
      .finally(() => setBusy(false))
  }

  return (
    <Modal labelledBy="share-modal-title" onClose={onClose} panelClassName="share-modal">
      <header className="share-modal__header">
        <h2 id="share-modal-title" className="share-modal__title">
          {t('title')}
        </h2>

        <button type="button" className="share-modal__close" aria-label={t('close')} onClick={onClose}>
          <svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
            <path d="M6 6l12 12M18 6L6 18" />
          </svg>
        </button>
      </header>

      <div className="share-modal__body">
        <div className="share-modal__preview" aria-busy={image === null && !failed}>
          {failed ? (
            <p className="share-modal__status">{t('error')}</p>
          ) : image ? (
            <img className="share-modal__image" src={image.url} alt={t('preview')} />
          ) : (
            <p className="share-modal__status">{t('generating')}</p>
          )}
        </div>

        <div className="share-modal__options">
          <div className="share-modal__option">
            <span id="share-orientation-title" className="share-modal__option-title">
              {t('orientation.title')}
            </span>
            <SegmentedControl
              options={orientationOptions}
              value={shareOrientation}
              onChange={(value) => updateSettings({ shareOrientation: value })}
              labelledBy="share-orientation-title"
            />
          </div>

          <label className="share-modal__checkbox">
            <input
              type="checkbox"
              checked={shareShowPuzzleName}
              onChange={(event) => updateSettings({ shareShowPuzzleName: event.target.checked })}
            />
            <span>{t('showName')}</span>
          </label>

          {/* The link is only sent with the share sheet: no link in a copied image. */}
          {shareAvailable && (
            <label className="share-modal__checkbox">
              <input
                type="checkbox"
                checked={shareIncludeLink}
                aria-describedby="share-link-description"
                onChange={(event) => updateSettings({ shareIncludeLink: event.target.checked })}
              />
              <span className="share-modal__checkbox-text">
                <span>{t('includeLink')}</span>
                <span id="share-link-description" className="share-modal__checkbox-description">
                  {t('includeLinkDescription')}
                </span>
              </span>
            </label>
          )}
        </div>

        <div className="share-modal__actions">
          {/* Filled in gold when it is the only action, outlined next to "Share". */}
          <button
            type="button"
            className={`share-modal__action ${shareAvailable ? 'share-modal__action--secondary' : 'share-modal__action--primary'}`}
            disabled={image === null || busy}
            onClick={handleCopy}
          >
            <ToolbarIcon icon={copyIcon} />
            <span>{t('copy')}</span>
          </button>

          {shareAvailable && (
            <button
              type="button"
              className="share-modal__action share-modal__action--primary"
              disabled={image === null || busy}
              onClick={handleShare}
            >
              <ToolbarIcon icon={shareIcon} />
              <span>{t('share')}</span>
            </button>
          )}
        </div>
      </div>
    </Modal>
  )
}
