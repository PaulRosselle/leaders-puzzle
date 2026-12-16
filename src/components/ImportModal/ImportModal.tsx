import { useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import importIcon from '../../assets/icons/import.svg'
import { PuzzleCodeFinder } from '../../data/parser/import/PuzzleCodeFinder'
import { Button } from '../Button/Button'
import { Modal } from '../Modal/Modal'
import './ImportModal.css'

type ImportModalProps = {
  /** Called with the first valid code found in the text (without any "#"). */
  onSubmit: (code: string) => void
  onClose: () => void
}

/**
 * Field where the player pastes a puzzle code (or any text that holds one,
 * e.g. a link). Same layout as the share modal: header with the close
 * button, then the field, its hint line, and the action at the bottom right.
 */
export function ImportModal({ onSubmit, onClose }: ImportModalProps) {
  const { t } = useTranslation('importModal')
  const [text, setText] = useState('')
  const [invalid, setInvalid] = useState(false)
  const textareaRef = useRef<HTMLTextAreaElement>(null)

  const submit = () => {
    const code = PuzzleCodeFinder.findFirstValid(text)

    if (code === null) {
      setInvalid(true)
      return
    }

    onSubmit(code)
  }

  return (
    <Modal
      labelledBy="import-modal-title"
      onClose={onClose}
      initialFocusRef={textareaRef}
      panelClassName="import-modal"
    >
      <header className="import-modal__header">
        <h2 id="import-modal-title" className="import-modal__title">
          {t('title')}
        </h2>

        <button type="button" className="import-modal__close" aria-label={t('close')} onClick={onClose}>
          <svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
            <path d="M6 6l12 12M18 6L6 18" />
          </svg>
        </button>
      </header>

      <div className="import-modal__body">
        <div className="import-modal__field-group">
          <textarea
            ref={textareaRef}
            className="import-modal__field"
            rows={3}
            value={text}
            placeholder={t('placeholder')}
            aria-label={t('fieldLabel')}
            aria-invalid={invalid}
            aria-describedby="import-modal-hint"
            spellCheck={false}
            autoComplete="off"
            autoCorrect="off"
            autoCapitalize="off"
            onChange={(event) => {
              setText(event.target.value)
              setInvalid(false)
            }}
            onKeyDown={(event) => {
              // Enter validates, Shift+Enter inserts a line break.
              if (event.key === 'Enter' && !event.shiftKey && !event.nativeEvent.isComposing) {
                event.preventDefault()
                submit()
              }
            }}
          />

          {/* One line for the example and the error: the panel keeps its height. */}
          <p id="import-modal-hint" className="import-modal__hint">
            {invalid ? (
              <span className="import-modal__error" role="alert">
                {t('invalid')}
              </span>
            ) : (
              <>
                {t('exampleLabel')} <code className="import-modal__example">{t('example')}</code>
              </>
            )}
          </p>
        </div>

        <div className="import-modal__actions">
          <Button variant="primary" size="lg" icon={importIcon} className="import-modal__submit" onClick={submit}>
            {t('submit')}
          </Button>
        </div>
      </div>
    </Modal>
  )
}
