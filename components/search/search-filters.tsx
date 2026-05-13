'use client'

const PAROISSES = [
  { value: 'bethleem', label: 'Bethléem' },
  { value: 'notre-dame-des-enfants', label: 'Notre-Dame des Enfants' },
  { value: 'caissargues', label: 'Caissargues' },
  { value: 'saint-pierre', label: 'Saint-Pierre' },
  { value: 'saint-cesaire', label: 'Saint-Césaire' },
] as const

const TYPES = [
  { value: 'annonces', label: 'Annonces' },
  { value: 'homelies', label: 'Homélies' },
  { value: 'evenements', label: 'Événements' },
  { value: 'groupes', label: 'Groupes' },
] as const

const PERIODS = [
  { value: '7d', label: '7 derniers jours' },
  { value: '30d', label: '30 derniers jours' },
  { value: '6m', label: '6 derniers mois' },
  { value: 'all', label: 'Tout' },
] as const

const SORTS = [
  { value: 'pertinence', label: 'Pertinence' },
  { value: 'recence', label: 'Plus récent' },
] as const

export interface SearchFiltersState {
  paroisse?: string
  type?: string
  period?: string
  sort?: string
}

interface SearchFiltersProps extends SearchFiltersState {
  onChange: (filters: SearchFiltersState) => void
}

export function SearchFilters({ paroisse, type, period, sort, onChange }: SearchFiltersProps) {
  function update(patch: Partial<SearchFiltersState>) {
    onChange({ paroisse, type, period, sort, ...patch })
  }

  return (
    <aside aria-label="Filtres de recherche" className="sticky top-4 flex flex-col gap-6 text-sm">
      <fieldset className="flex flex-col gap-2">
        <legend className="text-foreground mb-1 font-semibold">Paroisse</legend>
        {PAROISSES.map((p) => (
          <label key={p.value} className="flex cursor-pointer items-center gap-2">
            <input
              type="radio"
              name="paroisse"
              value={p.value}
              checked={paroisse === p.value}
              onChange={() => {
                update({ paroisse: p.value })
              }}
              className="accent-primary"
            />
            <span>{p.label}</span>
          </label>
        ))}
        {paroisse ? (
          <button
            type="button"
            onClick={() => {
              update({ paroisse: undefined })
            }}
            className="text-primary mt-1 text-left text-xs hover:underline"
          >
            Effacer
          </button>
        ) : null}
      </fieldset>

      <fieldset className="flex flex-col gap-2">
        <legend className="text-foreground mb-1 font-semibold">Type</legend>
        {TYPES.map((t) => (
          <label key={t.value} className="flex cursor-pointer items-center gap-2">
            <input
              type="radio"
              name="type"
              value={t.value}
              checked={type === t.value}
              onChange={() => {
                update({ type: t.value })
              }}
              className="accent-primary"
            />
            <span>{t.label}</span>
          </label>
        ))}
        {type ? (
          <button
            type="button"
            onClick={() => {
              update({ type: undefined })
            }}
            className="text-primary mt-1 text-left text-xs hover:underline"
          >
            Effacer
          </button>
        ) : null}
      </fieldset>

      <fieldset className="flex flex-col gap-2">
        <legend className="text-foreground mb-1 font-semibold">Période</legend>
        {PERIODS.map((p) => (
          <label key={p.value} className="flex cursor-pointer items-center gap-2">
            <input
              type="radio"
              name="period"
              value={p.value}
              checked={(period ?? 'all') === p.value}
              onChange={() => {
                update({ period: p.value === 'all' ? undefined : p.value })
              }}
              className="accent-primary"
            />
            <span>{p.label}</span>
          </label>
        ))}
      </fieldset>

      <fieldset className="flex flex-col gap-2">
        <legend className="text-foreground mb-1 font-semibold">Trier par</legend>
        {SORTS.map((s) => (
          <label key={s.value} className="flex cursor-pointer items-center gap-2">
            <input
              type="radio"
              name="sort"
              value={s.value}
              checked={(sort ?? 'pertinence') === s.value}
              onChange={() => {
                update({ sort: s.value })
              }}
              className="accent-primary"
            />
            <span>{s.label}</span>
          </label>
        ))}
      </fieldset>
    </aside>
  )
}
