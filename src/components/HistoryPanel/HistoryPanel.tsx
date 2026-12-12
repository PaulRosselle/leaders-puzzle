import { useEffect, useMemo, useRef } from 'react'
import { useTranslation } from 'react-i18next'
import arrowDownIcon from '../../assets/icons/arrow-down.svg'
import arrowRightIcon from '../../assets/icons/arrow-right.svg'
import shareIcon from '../../assets/icons/share.svg'
import { getAbilitySource } from '../../data/asset/AbilityAsset'
import { CHARACTER_KEYS } from '../../data/asset/CharacterAsset'
import { describeAction, type ActionAbility, type ActionDescription } from '../../data/history/ActionDescription'
import { PositionLabelMapper } from '../../data/parser/PositionLabelMapper'
import type { Action } from '../../gamelogic/entities/actions/Action'
import type { Character } from '../../gamelogic/entities/core/Character'
import { CharacterToken } from '../CharacterToken/CharacterToken'
import { Icon } from '../Icon/Icon'
import { IconButton } from '../Button/Button'
import { Tooltip } from '../Tooltip/Tooltip'
import './HistoryPanel.css'

/** Extra distance between an entry and its tooltip, in px (see useTooltip). */
const ENTRY_TOOLTIP_OFFSET = 2        

const ABILITY_ICONS: Record<ActionAbility, string | undefined> = {
  active: getAbilitySource('active'),
  special: getAbilitySource('special'),
}

type HistoryPanelProps = {
  actions: readonly Action[]
  /**
   * `vertical`: entries stacked, each one on a row (side panel).
   * `horizontal`: entries side by side, each one in a column (bars).
   */
  orientation: 'vertical' | 'horizontal'
  /** Goes back to the state just after the action at `index`. */
  onRestore: (index: number) => void
  /** Not wired yet: the button does nothing. */
  onShare?: () => void
}

/** Actions played since the start of the game, oldest first. */
export function HistoryPanel({ actions, orientation, onRestore, onShare }: HistoryPanelProps) {
  const { t } = useTranslation('history')
  const { t: tPieces } = useTranslation('pieces')
  const listRef = useRef<HTMLOListElement>(null)

  const descriptions = useMemo(() => actions.map(describeAction), [actions])

  // The latest action stays visible when the list scrolls.
  useEffect(() => {
    const list = listRef.current
    if (list === null) return
    list.scrollTo({ top: list.scrollHeight, left: list.scrollWidth, behavior: 'smooth' })
  }, [descriptions])

  const nameOf = (character: Character) => tPieces(`characters.${CHARACTER_KEYS[character.characterType]}.name`)

  const describe = (description: ActionDescription, index: number): string => {
    const values = {
      index: index + 1,
      character: nameOf(description.source),
      target: description.target ? nameOf(description.target) : '',
      transformed: description.transformedInto ? nameOf(description.transformedInto) : '',
      destination: description.destination ? PositionLabelMapper.toLabel(description.destination).toUpperCase() : '',
    }
    if (description.ability === null) return t('entry.movement', values)
    if (description.ability === 'special') {
      return description.destination ? t('entry.specialDestination', values) : t('entry.special', values)
    }
    if (description.target && description.transformedInto) return t('entry.abilityTransform', values)
    if (description.target && description.destination) return t('entry.abilityTargetDestination', values)
    if (description.target) return t('entry.abilityTarget', values)
    if (description.destination) return t('entry.abilityDestination', values)
    return t('entry.ability', values)
  }

  return (
    <section className={`history history--${orientation} bar-card`} aria-labelledby="history-title">
      <header className="history__header">
        <h2 id="history-title" className="section-label">
          {t('title')}
        </h2>
        <IconButton
          icon={shareIcon}
          label={t('share')}
          size="sm"
          className="history__share"
          disabled={actions.length === 0}
          onClick={onShare}
        />
      </header>

      {descriptions.length === 0 ? (
        <p className="history__empty">{t('empty')}</p>
      ) : (
        <ol ref={listRef} className="history__list">
          {descriptions.map((description, index) => {
            const isCurrent = index === descriptions.length - 1
            const label = describe(description, index)

            return (
              <li key={index} className="history__item">
                {/* The vertical list is in the side panel: the tooltip goes
                    towards the board rather than over the other entries. */}
                <Tooltip
                  content={{ title: label, hint: isCurrent ? t('current') : t('restore') }}
                  accessibleName={label}
                  placement={orientation === 'horizontal' ? 'top' : 'left'}
                  offset={ENTRY_TOOLTIP_OFFSET}
                >
                  {(tooltipProps) => (
                    <button
                      {...tooltipProps}
                      type="button"
                      className={`history__entry${isCurrent ? ' history__entry--current' : ''}`}
                      aria-label={label}
                      aria-current={isCurrent ? 'step' : undefined}
                      disabled={isCurrent}
                      onClick={() => onRestore(index)}
                    >
                      <CharacterToken character={description.source} className="history__element" decorative />
                      {description.ability && ABILITY_ICONS[description.ability] && (
                        <img
                          className="history__element history__ability"
                          src={ABILITY_ICONS[description.ability]}
                          alt=""
                          draggable={false}
                        />
                      )}
                      {description.target && (
                        <CharacterToken character={description.target} className="history__element" decorative />
                      )}
                      {description.transformedInto && (
                        <>
                          <Icon
                            icon={orientation === 'horizontal' ? arrowDownIcon : arrowRightIcon}
                            className="history__arrow"
                          />
                          <CharacterToken character={description.transformedInto} className="history__element" decorative />
                        </>
                      )}
                      {description.destination && (
                        <span className="history__element history__destination" aria-hidden="true">
                          {PositionLabelMapper.toLabel(description.destination)}
                        </span>
                      )}
                    </button>
                  )}
                </Tooltip>
              </li>
            )
          })}
        </ol>
      )}
    </section>
  )
}
