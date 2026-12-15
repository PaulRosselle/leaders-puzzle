import { useRef } from 'react'
import type { KeyboardEvent } from 'react'
import { useTranslation } from 'react-i18next'
import checkIcon from '../../assets/icons/check.svg'
import { getPortraitSource } from '../../data/asset/PortraitAsset'
import type { SkinType } from '../../data/skin/SkinType'
import type { CharacterType } from '../../gamelogic/enums/CharacterType'
import { Icon } from '../Icon/Icon'

type SkinPickerProps = {
  character: CharacterType
  options: readonly SkinType[]
  value: SkinType
  onChange: (skin: SkinType) => void
  /** Id of the element that names the group (the name of the character). */
  labelledBy: string
}

/**
 * Exclusive choice of the skin of one character: one portrait card per skin,
 * with the name of its series (radio group pattern).
 */
export function SkinPicker({ character, options, value, onChange, labelledBy }: SkinPickerProps) {
  const { t } = useTranslation('settings')
  const groupRef = useRef<HTMLDivElement>(null)

  // Arrow keys move the selection (and the focus), like native radio buttons.
  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const step =
      event.key === 'ArrowRight' || event.key === 'ArrowDown'
        ? 1
        : event.key === 'ArrowLeft' || event.key === 'ArrowUp'
          ? -1
          : 0
    if (step === 0) return

    event.preventDefault()
    const current = options.indexOf(value)
    const next = (current + step + options.length) % options.length

    onChange(options[next])
    groupRef.current?.querySelectorAll<HTMLElement>('[role="radio"]')[next]?.focus()
  }

  return (
    <div ref={groupRef} className="skin-picker" role="radiogroup" aria-labelledby={labelledBy} onKeyDown={handleKeyDown}>
      {options.map((skin) => {
        const selected = skin === value
        const source = getPortraitSource(character, skin)

        return (
          <button
            key={skin}
            type="button"
            role="radio"
            className="skin-picker__option"
            aria-checked={selected}
            // Only the selected option is reached with Tab (arrows do the rest).
            tabIndex={selected ? 0 : -1}
            onClick={() => onChange(skin)}
          >
            <span className="skin-picker__portrait">
              {source !== undefined && <img className="skin-picker__image" src={source} alt="" draggable={false} />}
              {selected && (
                <span className="skin-picker__check">
                  <Icon icon={checkIcon} />
                </span>
              )}
            </span>
            <span className="skin-picker__label">{t(`skins.series.${skin}`)}</span>
          </button>
        )
      })}
    </div>
  )
}
