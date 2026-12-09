import type { TFunction } from 'i18next'
import { useRef } from 'react'
import { useTranslation } from 'react-i18next'
import type { PuzzleError } from '../../data/puzzle/PuzzleError'
import { CharacterType } from '../../gamelogic/enums/CharacterType'
import { Team } from '../../gamelogic/enums/Team'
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

/** Tells the player why the puzzle of the URL cannot be played. */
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
      <h2 id="puzzle-error-modal-title" className="puzzle-error-modal__title">
        {tErrors('title')}
      </h2>

      <p className="puzzle-error-modal__intro">{tErrors('intro')}</p>

      <ul className="puzzle-error-modal__list">
        {errors.map((error, index) => (
          <li key={index}>{describeError(error, tErrors, tPieces)}</li>
        ))}
      </ul>

      <div className="puzzle-error-modal__footer">
        <button ref={closeRef} type="button" className="puzzle-error-modal__close" onClick={onClose}>
          {tErrors('close')}
        </button>
      </div>
    </Modal>
  )
}
