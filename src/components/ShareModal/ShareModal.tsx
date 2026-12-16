import { useEffect, useMemo, useState, type ChangeEvent, type CompositionEvent } from 'react'
import { useTranslation } from 'react-i18next'
import copyIcon from '../../assets/icons/copy.svg'
import shareIcon from '../../assets/icons/share.svg'
import { createHistoryImage, HISTORY_IMAGE_SCALE, historyImageUsesSkins } from '../../data/history/HistoryImage'
import { canShareFiles, copyImage, shareImage } from '../../data/history/shareImage'
import type { Puzzle } from '../../data/puzzle/Puzzle'
import { usePuzzleNames } from '../../hooks/usePuzzleNames'
import type { Action } from '../../gamelogic/entities/actions/Action'
import { SHARE_ORIENTATIONS, type ShareOrientation } from '../../settings/Settings'
import { useSettings } from '../../settings/useSettings'
import type { CharacterSkins } from '../../data/skin/SkinSeries'
import { SegmentedControl, type SegmentedOption } from '../controls/SegmentedControl'
import { Modal } from '../Modal/Modal'
import { Icon } from '../Icon/Icon'
import './ShareModal.css'

/** Name of a custom puzzle: at most 25 characters among these ones. */
export const CUSTOM_NAME_MAX_LENGTH = 25
const CUSTOM_NAME_CHARACTERS = new Set(
  'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789' +
  'ÀÁÂÃÄÅÆÇÈÉÊËÌÍÎÏÑÒÓÔÕÖØÙÚÛÜÝàáâãäåæçèéêëìíîïñòóôõöøùúûüýþÿŒœŠšŽžŸ &',
)

/**
 * Removes the characters that are not allowed, then cuts at the maximum length.
 * NFC first: an accent typed or pasted as two characters (e + ◌́, macOS) becomes one (é).
 */
export function sanitizeCustomName(value: string): string {
  let result = ''
  for (const character of value.normalize('NFC')) {
    if (!CUSTOM_NAME_CHARACTERS.has(character)) continue
    result += character
    if (result.length === CUSTOM_NAME_MAX_LENGTH) break
  }
  return result
}

/** Delay before the image is generated again while the player types. */
const NAME_DEBOUNCE_MS = 300

function useDebouncedValue<T>(value: T, delay: number): T {
  const [debounced, setDebounced] = useState(value)
  useEffect(() => {
    const timeout = setTimeout(() => setDebounced(value), delay)
    return () => clearTimeout(timeout)
  }, [value, delay])
  return debounced
}

type ShareModalProps = {
  actions: readonly Action[]
  /** `null` for a custom puzzle. */
  puzzle: Puzzle | null
  /**
   * Name typed for a custom puzzle (ignored for an official or community one). Kept by the
   * parent: it survives the closing of the modal, but it is not saved.
   */
  customName: string
  onCustomNameChange: (name: string) => void
  onClose: () => void
  /** Result to confirm with a toast (not called when the player cancels the share sheet). */
  onDone: (outcome: 'copied' | 'downloaded' | 'shared' | 'shareFailed') => void
}

/**
 * "leaders-puzzle-12.png" for an official puzzle, the name of a community
 * puzzle in plain letters ("leaders-wanderers-curse.png"), and a generic name
 * for a custom one.
 */
function getFileName(puzzle: Puzzle | null): string {
  if (puzzle?.kind === 'official') return `leaders-puzzle-${puzzle.id}.png`

  const slug = (puzzle?.name ?? '')
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase()
    .replace(/['’]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 40)
    .replace(/-+$/, '')

  return slug ? `leaders-${slug}.png` : 'leaders-puzzle.png'
}

type PreparedImage = { blob: Blob; url: string }

/** Default skins: stable object, so that the image request is not recreated at each render. */
const NO_SKINS: CharacterSkins = {}

type ImageRequest = {
  readonly actions: ShareModalProps['actions']
  readonly orientation: ShareOrientation
  readonly title: string | null
  readonly skins: CharacterSkins
}

/**
 * Preview of the image of the history, with its options. The image is
 * generated as soon as the modal opens (and again when an option changes):
 * the buttons then use it at once, which Safari requires.
 *
 * Two explicit buttons: "Copy" puts the image itself in the clipboard (to
 * paste it in a conversation), "Share" opens the share sheet of the system
 * (only where the browser can share files).
 */
export function ShareModal({ actions, puzzle, customName, onCustomNameChange, onClose, onDone }: ShareModalProps) {
  const { t } = useTranslation('share')
  const { t: tIdentity } = useTranslation('identity')
  const { settings, updateSettings } = useSettings()
  const { shareOrientation, shareShowPuzzleName, shareIncludeLink, shareUseSkins, characterSkins } = settings
  // The option is only offered when it changes the image. The saved choice is kept otherwise.
  const canUseSkins = historyImageUsesSkins(actions, characterSkins)
  const imageSkins = shareUseSkins ? characterSkins : NO_SKINS

  const [image, setImage] = useState<PreparedImage | null>(null)
  // Last generation that ended (image ready or error), with the request it answered.
  const [settled, setSettled] = useState<{ request: ImageRequest; failed: boolean } | null>(null)
  const [busy, setBusy] = useState(false)
  const [shareAvailable] = useState(canShareFiles)

  const isCustom = puzzle === null
  const defaultCustomName = tIdentity('custom')

  // Sanitized again here: during a composition (dead key, IME) the raw text is kept.
  const typedName = sanitizeCustomName(customName).trim().replace(/ {2,}/g, ' ')
  const { longName } = usePuzzleNames()
  const puzzleName = puzzle ? longName(puzzle) : typedName || defaultCustomName
  const fileName = getFileName(puzzle)

  // The image follows the name with a delay, not at each key.
  const imageName = useDebouncedValue(puzzleName, NAME_DEBOUNCE_MS)
  const imageTitle = shareShowPuzzleName ? imageName : null
  // A new object each time an option changes: the image of an older request
  // does not count as the current one.
  const imageRequest: ImageRequest = useMemo(
    () => ({ actions, orientation: shareOrientation, title: imageTitle, skins: imageSkins }),
    [actions, shareOrientation, imageTitle, imageSkins],
  )
  const generating = settled?.request !== imageRequest
  const failed = !generating && settled.failed
  // The shown image does not have the typed name yet: copying it now would send the old one.
  const imageOutdated = generating || (shareShowPuzzleName && imageName !== puzzleName)

  const orientationOptions: readonly SegmentedOption<ShareOrientation>[] = useMemo(
    () => SHARE_ORIENTATIONS.map((value) => ({ value, label: t(`orientation.${value}`) })),
    [t],
  )

  // The previous image stays shown until the new one is ready.
  useEffect(() => {
    let active = true

    createHistoryImage(imageRequest.actions, {
      orientation: imageRequest.orientation,
      title: imageRequest.title,
      skins: imageRequest.skins,
    })
      .then((blob) => {
        if (!active) return
        setImage({ blob, url: URL.createObjectURL(blob) })
        setSettled({ request: imageRequest, failed: false })
      })
      .catch((error) => {
        console.error('History image error', error)
        if (active) setSettled({ request: imageRequest, failed: true })
      })

    return () => {
      active = false
    }
  }, [imageRequest])

  // Each image is released once replaced (or when the modal closes).
  useEffect(() => {
    if (image === null) return
    return () => URL.revokeObjectURL(image.url)
  }, [image])

  const handleNameChange = (event: ChangeEvent<HTMLInputElement>) => {
    const { value } = event.target
    // Not filtered during a composition: the dead key "^" would be removed before "ê" exists.
    const composing = (event.nativeEvent as InputEvent).isComposing
    onCustomNameChange(composing ? value : sanitizeCustomName(value))
  }

  const handleNameCompositionEnd = (event: CompositionEvent<HTMLInputElement>) => {
    onCustomNameChange(sanitizeCustomName(event.currentTarget.value))
  }

  const actionsDisabled = image === null || busy || imageOutdated

  // Both called at once, without waiting for anything (see shareImage.ts).
  const handleCopy = () => {
    if (image === null || actionsDisabled) return
    setBusy(true)

    copyImage(image.blob, fileName)
      .then((outcome) => {
        onDone(outcome)
        onClose()
      })
      .finally(() => setBusy(false))
  }

  const handleShare = () => {
    if (image === null || actionsDisabled) return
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

  const showNameCheckbox = (
    <label className="share-modal__checkbox">
      <input
        type="checkbox"
        checked={shareShowPuzzleName}
        onChange={(event) => updateSettings({ shareShowPuzzleName: event.target.checked })}
      />
      <span>{t('showName')}</span>
    </label>
  )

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
            <img
              className="share-modal__image"
              src={image.url}
              alt={t('preview')}
              onLoad={(event) => {
                const img = event.currentTarget
                img.style.width = `${img.naturalWidth / HISTORY_IMAGE_SCALE}px`
              }}
            />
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

          {/* Custom puzzle: its name on the same row. Always enabled: it is also the title of the share sheet. */}
          {isCustom ? (
            <div className="share-modal__option">
              {showNameCheckbox}
              <input
                type="text"
                className="share-modal__name-input"
                value={customName}
                placeholder={defaultCustomName}
                aria-label={t('customName.label')}
                maxLength={CUSTOM_NAME_MAX_LENGTH}
                autoComplete="off"
                autoCorrect="off"
                autoCapitalize="words"
                spellCheck={false}
                enterKeyHint="done"
                onChange={handleNameChange}
                onCompositionEnd={handleNameCompositionEnd}
              />
            </div>
          ) : (
            showNameCheckbox
          )}

          {canUseSkins && (
            <label className="share-modal__checkbox">
              <input
                type="checkbox"
                checked={shareUseSkins}
                aria-describedby="share-skins-description"
                onChange={(event) => updateSettings({ shareUseSkins: event.target.checked })}
              />
              <span className="share-modal__checkbox-text">{t('useSkins')}</span>
            </label>
          )}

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
            disabled={actionsDisabled}
            onClick={handleCopy}
          >
            <Icon icon={copyIcon} />
            <span>{t('copy')}</span>
          </button>

          {shareAvailable && (
            <button
              type="button"
              className="share-modal__action share-modal__action--primary"
              disabled={actionsDisabled}
              onClick={handleShare}
            >
              <Icon icon={shareIcon} />
              <span>{t('share')}</span>
            </button>
          )}
        </div>
      </div>
    </Modal>
  )
}