import type { TFunction } from 'i18next'
import { useRef } from 'react'
import { useTranslation } from 'react-i18next'
import alertIcon from '../../assets/icons/alert.svg'
import type { PuzzleError } from '../../data/puzzle/PuzzleError'
import { Team } from '../../gamelogic/enums/Team'
import { Button } from '../Button/Button'
import { Icon } from '../Icon/Icon'
import { Modal } from '../Modal/Modal'
import './PuzzleErrorModal.css'
import { CHARACTER_KEYS } from '../../data/asset/CharacterAsset'

type PuzzleErrorModalProps = {
  errors: readonly PuzzleError[]
  onClose: () => void
}

type Translate = TFunction<'puzzleErrors'>
type TranslatePieces = TFunction<'pieces'>

function describeError(error: PuzzleError, tErrors: Translate, tPieces: TranslatePieces): string {
  switch (error.code) {
    case 'emptyPlayerTeam':
      return tErrors('errors.emptyPlayerTeam')
    case 'unknownCharacter':
      return tErrors('errors.unknownCharacter', { characterId: error.characterId })
    case 'unexpected':
      return tErrors('errors.unexpected')
    case 'frogLimit':
      return tErrors('errors.frogLimit')
    case 'leaderTransformedIntoFrog':
      return tErrors('errors.leaderTransformedIntoFrog')
    case 'leaderMissing':
      return tErrors('errors.leaderMissing', { team: describeTeam(error.team, tErrors) })
    case 'leaderCaptured':
      return tErrors('errors.leaderCaptured', { team: describeTeam(error.team, tErrors) })
    case 'leaderSurrounded':
      return tErrors('errors.leaderSurrounded', { team: describeTeam(error.team, tErrors) })
    case 'oneLeaderPerTeam':
      return tErrors('errors.oneLeaderPerTeam')
    case 'onePerTeamCharacter':
      return tErrors('errors.onePerTeamCharacter', { character: tPieces(`characters.${CHARACTER_KEYS[error.characterType]}.name`) })
    case 'hermitAndCubLimit':
      return tErrors('errors.hermitAndCubLimit')
  }
}

function describeTeam(team: Team, t: Translate): string {
  return team === Team.Black ? t('teams.black') : t('teams.white')
}

/**
 * Tells the player why the puzzle of the URL cannot be played. Same layout as
 * the other modals: header with the close button, the errors in a frame, and
 * "Close" at the bottom right (focused on opening: Enter closes).
 */
export function PuzzleErrorModal({ errors, onClose }: PuzzleErrorModalProps) {
  const { t: tErrors } = useTranslation('puzzleErrors')
  const { t: tPieces } = useTranslation('pieces')
  const closeRef = useRef<HTMLButtonElement>(null)

  return (
    <Modal
      labelledBy="puzzle-error-modal-title"
      onClose={onClose}
      initialFocusRef={closeRef}
      panelClassName="puzzle-error-modal"
    >
      <header className="puzzle-error-modal__header">
        <h2 id="puzzle-error-modal-title" className="puzzle-error-modal__title">
          {tErrors('title')}
        </h2>

        <button type="button" className="puzzle-error-modal__close" aria-label={tErrors('close')} onClick={onClose}>
          <svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
            <path d="M6 6l12 12M18 6L6 18" />
          </svg>
        </button>
      </header>

      <div className="puzzle-error-modal__body">
        <p id="puzzle-error-modal-intro" className="puzzle-error-modal__intro">
          {tErrors('intro')}
        </p>

        <ul className="puzzle-error-modal__list" aria-labelledby="puzzle-error-modal-intro">
          {errors.map((error, index) => (
            <li key={index} className="puzzle-error-modal__item">
              <Icon icon={alertIcon} className="puzzle-error-modal__item-icon" />
              <span>{describeError(error, tErrors, tPieces)}</span>
            </li>
          ))}
        </ul>

        <div className="puzzle-error-modal__actions">
          <Button buttonRef={closeRef} variant="primary" size="lg" className="puzzle-error-modal__action" onClick={onClose}>
            {tErrors('close')}
          </Button>
        </div>
      </div>
    </Modal>
  )
}