import { useTranslation } from 'react-i18next'
import infoIcon from '../../assets/icons/info.svg'
import { useMediaQuery } from '../../hooks/useMediaQuery'
import { Icon } from '../Icon/Icon'
import './CharacterHint.css'

type CharacterHintProps = {
  className?: string
}

/**
 * How to display the description of a character (right click, or long
 * press), under the history: in the side panel (landscape, see InfoPanel)
 * and in the "more" sheet (portrait, see MoreSheet).
 *
 * The text follows the pointers of the device, not the orientation (a tablet
 * in landscape, a narrow window of a computer in portrait): the right click
 * first when there is a mouse or a touchpad (also on a hybrid device, where
 * both work), the long press only on a touch screen. It changes when a mouse
 * is plugged in or removed.
 */
export function CharacterHint({ className }: CharacterHintProps) {
  const { t } = useTranslation('pieces')
  const hasFinePointer = useMediaQuery('(any-pointer: fine)')

  return (
    <p className={className ? `character-hint ${className}` : 'character-hint'}>
      <Icon icon={infoIcon} className="character-hint__icon" />
      {t(hasFinePointer ? 'descriptionHint.pointer' : 'descriptionHint.touch')}
    </p>
  )
}
