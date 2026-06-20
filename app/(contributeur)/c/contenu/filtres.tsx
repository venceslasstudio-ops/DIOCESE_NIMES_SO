import Link from 'next/link'
import type { CSSProperties } from 'react'

import { I } from '@/components/contributeur/icons'
import {
  buildContenuHref,
  CONTENU_TYPES,
  STATUT_FILTERS,
  TYPE_CONFIG,
  type ContenuType,
  type StatutFilter,
} from '@/lib/contributeur/contenu-config'

interface FiltresProps {
  type: ContenuType | 'tous'
  statut: StatutFilter
  q: string
  /** Mode démo dev : ?role= à conserver dans la navigation. */
  demoRole?: string
}

const chipRowStyle: CSSProperties = {
  display: 'flex',
  gap: 6,
  overflowX: 'auto',
  scrollbarWidth: 'none',
  padding: '0 14px',
}

export function ContenuFiltres({ type, statut, q, demoRole }: FiltresProps) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 10, paddingTop: 4 }}>
      {/* Recherche (GET → navigation server-side) */}
      <form action="/c/contenu" method="get" style={{ padding: '0 14px' }} role="search">
        {type !== 'tous' ? <input type="hidden" name="type" value={type} /> : null}
        {statut !== 'tous' ? <input type="hidden" name="statut" value={statut} /> : null}
        {demoRole ? <input type="hidden" name="role" value={demoRole} /> : null}
        <div style={{ position: 'relative' }}>
          <span
            aria-hidden="true"
            style={{
              position: 'absolute',
              left: 14,
              top: '50%',
              transform: 'translateY(-50%)',
              color: 'var(--c-text-muted)',
              display: 'grid',
              placeItems: 'center',
            }}
          >
            <I.search size={16} />
          </span>
          <input
            type="search"
            name="q"
            defaultValue={q}
            className="input"
            style={{ height: 44, paddingLeft: 40 }}
            placeholder="Rechercher par titre"
            aria-label="Rechercher un contenu par titre"
            maxLength={100}
            enterKeyHint="search"
          />
        </div>
      </form>

      {/* Chips type */}
      <nav aria-label="Filtrer par type de contenu" style={chipRowStyle}>
        <Link
          href={buildContenuHref({ statut, q, role: demoRole })}
          className={type === 'tous' ? 'chip dark' : 'chip outline'}
          aria-current={type === 'tous' ? 'true' : undefined}
        >
          Tous
        </Link>
        {CONTENU_TYPES.map((t) => (
          <Link
            key={t}
            href={buildContenuHref({ type: t, statut, q, role: demoRole })}
            className={type === t ? 'chip dark' : 'chip outline'}
            aria-current={type === t ? 'true' : undefined}
          >
            {TYPE_CONFIG[t].label}
          </Link>
        ))}
      </nav>

      {/* Chips statut */}
      <nav aria-label="Filtrer par statut" style={chipRowStyle}>
        {STATUT_FILTERS.map((s) => (
          <Link
            key={s.value}
            href={buildContenuHref({ type, statut: s.value, q, role: demoRole })}
            className={statut === s.value ? 'chip dark' : 'chip outline'}
            aria-current={statut === s.value ? 'true' : undefined}
          >
            {s.label}
          </Link>
        ))}
      </nav>
    </div>
  )
}
