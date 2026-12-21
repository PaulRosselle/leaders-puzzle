import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import chevronRightIcon from '../../assets/icons/chevron-right.svg'
import { countCustomSkins } from '../../data/skin/SkinSeries'
import { Icon } from '../Icon/Icon'
import { SkinsModal } from '../SkinsModal/SkinsModal'
import { ANIMATION_SPEED_LEVELS, type Language } from '../../settings/Settings'
import { useSettings } from '../../settings/useSettings'
import { Modal } from '../Modal/Modal'
import { SegmentedControl, type SegmentedOption } from '../controls/SegmentedControl'
import { Slider } from '../controls/Slider'
import { Switch } from '../controls/Switch'
import { SettingRow } from './SettingRow'
import './SettingsModal.css'
import { BoardBackground } from '../../data/board/BoardBackground'
import { HighlightColor } from '../../data/highlight/HighlightColor'
import { HighlightColorControl, type HighlightColorOption } from '../controls/HighlightColorControl/HighlightColorControl'

// Each language is written in its own language, so that anyone can find theirs.
const LANGUAGE_OPTIONS: readonly SegmentedOption<Language>[] = [
  { value: 'fr', label: 'Français' },
  { value: 'en', label: 'English' },
]

const HIGHLIGHT_COLOR_OPTIONS: readonly HighlightColorOption[] = [
  { value: HighlightColor.Default, label: 'Default' },
  { value: HighlightColor.Blue, label: 'Blue' },
  { value: HighlightColor.Red, label: 'Red' },
  { value: HighlightColor.Green, label: 'Green' },
  { value: HighlightColor.Neon, label: 'Neon' },
]

/** "×0,75" in French, "×0.75" in English. */
function formatSpeed(speed: number, language: Language): string {
  return `×${new Intl.NumberFormat(language).format(speed)}`
}

export function SettingsModal({ onClose }: { onClose: () => void }) {
  const { t } = useTranslation('settings')
  const { settings, updateSettings } = useSettings()
  // SegmentedControl works with strings, whereas BoardBackground is a numeric enum.
  const boardBackgroundOptions: readonly SegmentedOption<string>[] = [
    { value: String(BoardBackground.Default), label: t('boardBackground.default') },
    { value: String(BoardBackground.Dark), label: t('boardBackground.dark') },
  ]
  const speedIndex = Math.max(0, ANIMATION_SPEED_LEVELS.indexOf(settings.animationSpeed))
  const [skinsOpen, setSkinsOpen] = useState(false)
  const customSkinCount = countCustomSkins(settings.characterSkins)

  return (
    <>
      <Modal labelledBy="settings-modal-title" onClose={onClose} panelClassName="settings-modal">
        <header className="settings-modal__header">
          <h2 id="settings-modal-title" className="settings-modal__title">
            {t('title')}
          </h2>

          <button type="button" className="settings-modal__close" aria-label={t('close')} onClick={onClose}>
            <svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
              <path d="M6 6l12 12M18 6L6 18" />
            </svg>
          </button>
        </header>

        <div className="settings-modal__body">
          <SettingRow
            id="setting-coordinates"
            title={t('coordinates.title')}
          >
            {(a11y) => (
              <Switch
                checked={settings.showBoardCoordinates}
                onChange={(showBoardCoordinates) => updateSettings({ showBoardCoordinates })}
                {...a11y}
              />
            )}
          </SettingRow>

          {/* Animations: one switch for all of them; their settings are shown only when they are on. */}
          <section className="setting-group" aria-labelledby="setting-animations-title">
            <SettingRow id="setting-animations" title={t('animations.title')}>
              {(a11y) => (
                <Switch
                  checked={settings.animationsEnabled}
                  onChange={(animationsEnabled) => updateSettings({ animationsEnabled })}
                  {...a11y}
                />
              )}
            </SettingRow>

            {/* Hidden (not grayed) while off: their values are kept for when they come back. */}
            {settings.animationsEnabled && (
              <div className="setting-group__content">
                <SettingRow
                  id="setting-animation-speed"
                  title={t('animationSpeed.title')}
                  layout="stacked"
                  className="setting-row--sub"
                >
                  {(a11y) => (
                    <Slider
                      min={0}
                      max={ANIMATION_SPEED_LEVELS.length - 1}
                      value={speedIndex}
                      onChange={(index) => updateSettings({ animationSpeed: ANIMATION_SPEED_LEVELS[index] })}
                      valueText={formatSpeed(ANIMATION_SPEED_LEVELS[speedIndex], settings.language)}
                      minLabel={t('animationSpeed.slow')}
                      maxLabel={t('animationSpeed.fast')}
                      {...a11y}
                    />
                  )}
                </SettingRow>

                <SettingRow
                  id="setting-playable-animation"
                  title={t('playableAnimation.title')}
                  description={t('playableAnimation.description')}
                  className="setting-row--sub"
                >
                  {(a11y) => (
                    <Switch
                      checked={settings.playableAnimation}
                      onChange={(playableAnimation) => updateSettings({ playableAnimation })}
                      {...a11y}
                    />
                  )}
                </SettingRow>
              </div>
            )}
          </section>

          <SettingRow
            id="setting-highlight-color"
            title={t('highlightColor.title')}
            layout="stacked"
          >
            {(a11y) => (
              <HighlightColorControl
                options={HIGHLIGHT_COLOR_OPTIONS}
                value={settings.highlightColor}
                onChange={(highlightColor) => updateSettings({ highlightColor })}
                {...a11y}
              />
            )}
          </SettingRow>

          <SettingRow
            id="setting-board-background"
            title={t('boardBackground.title')}
          >
            {(a11y) => (
              <SegmentedControl
                options={boardBackgroundOptions}
                value={String(settings.boardBackground)}
                onChange={(boardBackground) => updateSettings({ boardBackground: Number(boardBackground) as BoardBackground })}
                {...a11y}
              />
            )}
          </SettingRow>

          {/* Opens the skins modal, above this one. */}
          <button
            type="button"
            className="setting-link"
            aria-haspopup="dialog"
            aria-describedby="setting-skins-description"
            onClick={() => setSkinsOpen(true)}
          >
            <span className="setting-link__text">
              <span className="setting-row__title">{t('skins.title')}</span>
              <span id="setting-skins-description" className="setting-row__description">
                {customSkinCount === 0 ? t('skins.default') : t('skins.custom', { count: customSkinCount })}
              </span>
            </span>
            <Icon icon={chevronRightIcon} className="setting-link__chevron" />
          </button>

          <SettingRow id="setting-language" title={t('language.title')}>
            {(a11y) => (
              <SegmentedControl
                options={LANGUAGE_OPTIONS}
                value={settings.language}
                onChange={(language) => updateSettings({ language })}
                {...a11y}
              />
            )}
          </SettingRow>
        </div>
      </Modal>

      {/* Sibling of the settings (not inside their panel): stacked above them. */}
      {skinsOpen && <SkinsModal onBack={() => setSkinsOpen(false)} onClose={onClose} />}
    </>
  )
}