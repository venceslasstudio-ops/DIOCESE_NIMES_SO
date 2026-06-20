import Link from 'next/link'

import type { Utilisateur } from '../../payload-types'
import { getRecentVieParoisse } from '../../lib/vie-paroisse/get-vie-paroisse'
import { VieParoisseSection } from '../vie-paroisse/vie-paroisse-section'

interface Props {
  user: Utilisateur | null
  paroisseSlug?: string | null
}

export async function VieParoisseSectionGuarded({ user, paroisseSlug }: Props) {
  // Vérifier le consentement utilisateur (story 6.6)
  const privacyPrefs = user?.privacyPrefs as { vieParoisseVisibility?: boolean } | undefined
  if (privacyPrefs?.vieParoisseVisibility === false) {
    return null
  }

  // Vérifier qu'il y a des items récents
  const items = await getRecentVieParoisse(paroisseSlug, 6).catch(() => [])
  if (items.length === 0) {
    return null
  }

  return (
    <aside aria-labelledby="vie-paroisse-heading">
      <div
        style={{
          display: 'flex',
          alignItems: 'baseline',
          justifyContent: 'space-between',
          padding: '20px 0 8px',
        }}
      >
        <h2
          id="vie-paroisse-heading"
          style={{
            fontFamily: 'var(--ff-display)',
            fontSize: 20,
            fontWeight: 600,
            letterSpacing: '-0.02em',
            color: 'var(--c-text)',
            margin: 0,
          }}
        >
          Vie de la paroisse
        </h2>
        <Link
          href="/vie-paroisse"
          style={{ fontSize: 12, color: 'var(--c-secondary)', textDecoration: 'none' }}
        >
          Voir tout
        </Link>
      </div>
      <VieParoisseSection paroisse={paroisseSlug} />
    </aside>
  )
}
