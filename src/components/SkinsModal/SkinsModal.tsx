import { useMemo } from 'react'
import { useTranslation } from 'react-i18next'
import chevronLeftIcon from '../../assets/icons/chevron-left.svg'
import { CHARACTER_KEYS } from '../../data/asset/CharacterAsset'
import {
  countCustomSkins,
  getAvailableSkins,
  resolveSkin,
  SKINNABLE_CHARACTERS,
  withCharacterSkin,
} from '../../data/skin/SkinSeries'
import { useSettings } from '../../settings/useSettings'
import { Button } from '../Button/Button'
import { Icon } from '../Icon/Icon'
import { Modal } from '../Modal/Modal'
import { SkinPicker } from './SkinPicker'
import '../SettingsModal/SettingsModal.css'
import './SkinsModal.css'

type SkinsModalProps = {
  /** Back to the settings (this modal only). */
  onBack: () => void
  /** Closes this modal and the settings. */
  onClose: () => void
}

/**
 * Choice of the skin of each character that has alternatives. Opened above
 * the settings: Escape, the back button and a click outside go back to them.
 * A choice is applied (and saved) right away, like the other settings.
 */
export function SkinsModal({ onBack, onClose }: SkinsModalProps) {
  const { t } = useTranslation('settings')
  const { t: tPieces } = useTranslation('pieces')
  const { settings, updateSettings } = useSettings()
  const { characterSkins, language } = settings

  // Sorted by the name displayed, which depends on the language.
  const characters = useMemo(() => {
    const nameOf = (character: (typeof SKINNABLE_CHARACTERS)[number]) =>
      tPieces(`characters.${CHARACTER_KEYS[character]}.name`)
    return SKINNABLE_CHARACTERS.map((character) => ({ character, name: nameOf(character) })).sort((a, b) =>
      a.name.localeCompare(b.name, language),
    )
  }, [tPieces, language])

  const hasCustomSkins = countCustomSkins(characterSkins) > 0

  return (
    <Modal labelledBy="skins-modal-title" onClose={onBack} panelClassName="settings-modal skins-modal" fullscreen>
      <header className="settings-modal__header">
        <button type="button" className="settings-modal__close skins-modal__back" aria-label={t('skins.back')} onClick={onBack}>
          <Icon icon={chevronLeftIcon} />
        </button>

        <h2 id="skins-modal-title" className="settings-modal__title">
          {t('skins.title')}
        </h2>

        <button type="button" className="settings-modal__close" aria-label={t('close')} onClick={onClose}>
          <svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
            <path d="M6 6l12 12M18 6L6 18" />
          </svg>
        </button>
      </header>

      <div className="settings-modal__body skins-modal__body">
        {characters.map(({ character, name }) => {
          const titleId = `skins-modal-character-${CHARACTER_KEYS[character]}`
          return (
            <section key={character} className="skins-modal__character">
              <p id={titleId} className="setting-row__title">
                {name}
              </p>
              <SkinPicker
                character={character}
                options={getAvailableSkins(character)}
                value={resolveSkin(characterSkins, character)}
                onChange={(skin) => updateSettings({ characterSkins: withCharacterSkin(characterSkins, character, skin) })}
                labelledBy={titleId}
              />
            </section>
          )
        })}
      </div>

      <footer className="skins-modal__footer">
        <Button
          variant="secondary"
          size="md"
          disabled={!hasCustomSkins}
          onClick={() => updateSettings({ characterSkins: {} })}
        >
          {t('skins.reset')}
        </Button>
      </footer>
    </Modal>
  )
}
