import { useEffect, useMemo, useRef } from 'react'
import { useTranslation } from 'react-i18next'
import shareIcon from '../../assets/icons/share.svg'
import { getAbilitySource } from '../../data/asset/AbilityAsset'
import { CHARACTER_KEYS } from '../../data/asset/CharacterAsset'
import { describeAction, type ActionDescription } from '../../data/history/ActionDescription'
import { PositionLabelMapper } from '../../data/parser/PositionLabelMapper'
import type { Action } from '../../gamelogic/entities/actions/Action'
import type { Character } from '../../gamelogic/entities/core/Character'
import { CharacterToken } from '../CharacterToken/CharacterToken'
import { ToolbarIcon } from '../Toolbar/ToolbarIcon'
import './HistoryPanel.css'

const ABILITY_ICON = getAbilitySource('active')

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
      destination: description.destination ? PositionLabelMapper.toLabel(description.destination).toUpperCase() : '',
    }
    if (!description.isAbility) return t('entry.movement', values)
    if (description.target && description.destination) return t('entry.abilityTargetDestination', values)
    if (description.target) return t('entry.abilityTarget', values)
    if (description.destination) return t('entry.abilityDestination', values)
    return t('entry.ability', values)
  }

  return (
    <section className={`history history--${orientation}`} aria-labelledby="history-title">
      <header className="history__header">
        <h2 id="history-title" className="history__title">
          {t('title')}
        </h2>
        <button
          type="button"
          className="history__share"
          aria-label={t('share')}
          title={t('share')}
          disabled={actions.length === 0}
          onClick={onShare}
        >
          <ToolbarIcon icon={shareIcon} />
        </button>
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
                <button
                  type="button"
                  className={`history__entry${isCurrent ? ' history__entry--current' : ''}`}
                  aria-label={label}
                  aria-current={isCurrent ? 'step' : undefined}
                  title={isCurrent ? `${label}\n${t('current')}` : `${label}\n${t('restore')}`}
                  disabled={isCurrent}
                  onClick={() => onRestore(index)}
                >
                  <CharacterToken character={description.source} className="history__element" decorative />
                  {description.isAbility && ABILITY_ICON && (
                    <img className="history__element history__ability" src={ABILITY_ICON} alt="" draggable={false} />
                  )}
                  {description.target && (
                    <CharacterToken character={description.target} className="history__element" decorative />
                  )}
                  {description.destination && (
                    <span className="history__element history__destination" aria-hidden="true">
                      {PositionLabelMapper.toLabel(description.destination)}
                    </span>
                  )}
                </button>
              </li>
            )
          })}
        </ol>
      )}
    </section>
  )
}
