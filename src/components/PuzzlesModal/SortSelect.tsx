import { useTranslation } from 'react-i18next'
import type { CommunityPuzzleSort, OfficialPuzzleSort } from '../../settings/Settings'

type Sort = OfficialPuzzleSort | CommunityPuzzleSort

type SortSelectProps<T extends Sort> = {
  value: T
  options: readonly T[]
  onChange: (value: T) => void
}

/**
 * Sort of the list shown, in the header of the modal: a native `<select>`
 * (accessible, native picker on phones), invisible over a custom face. Large
 * screen: "[icon] Difficulty v", the current order stays readable; narrow
 * screen: the icon alone, as small as the close button opposite.
 */
export function SortSelect<T extends Sort>({ value, options, onChange }: SortSelectProps<T>) {
  const { t } = useTranslation('puzzles')
  // Widened to the union: the typed keys of i18next do not go through a generic.
  const sortLabel = (sort: Sort) => t(`sort.${sort}`)

  return (
    <span className="sort-select">
      <svg className="sort-select__icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M4 6h9M4 12h6M4 18h3M17 5v14M14 16l3 3 3-3" />
      </svg>
      <span className="sort-select__value" aria-hidden="true">
        {sortLabel(value)}
      </span>
      <svg className="sort-select__chevron" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M6 9l6 6 6-6" />
      </svg>

      <select
        className="sort-select__native"
        value={value}
        aria-label={t('sort.label')}
        onChange={(event) => onChange(event.target.value as T)}
      >
        {options.map((option) => (
          <option key={option} value={option}>
            {sortLabel(option)}
          </option>
        ))}
      </select>
    </span>
  )
}