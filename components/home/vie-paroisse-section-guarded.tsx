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
      <VieParoisseSection paroisse={paroisseSlug} />
    </aside>
  )
}
