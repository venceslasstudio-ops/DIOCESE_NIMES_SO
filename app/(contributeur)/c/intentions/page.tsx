import { getPayload } from 'payload'
import config from '@payload-config'

import { CFrame, CNavbar, CTopBar } from '@/components/contributeur/primitives'
import { DemoBanner } from '@/components/contributeur/demo-banner'
import { requireContributorAccess } from '@/lib/contributeur/require-access'

import { IntentionsTabs, type ApprovedIntention } from './intentions-tabs'

export const dynamic = 'force-dynamic'

export const metadata = { title: 'Intentions de prière' }

/** Limite de la vue de suivi « Approuvées » (M5). */
const APPROVED_LIMIT = 50

/**
 * Suivi des intentions de prière (M5). La file de relecture reste dans
 * l'inbox de modération unifiée (`/c/moderation?type=intentions`) : l'onglet
 * « En attente » y renvoie. L'onglet « Approuvées » est la vue de suivi qui
 * manquait — les intentions déjà validées, du plus récent au plus ancien.
 */
export default async function IntentionsPage({
  searchParams,
}: {
  searchParams: Promise<{ role?: string }>
}) {
  const { role } = await searchParams
  const { uiRole, roleQS } = await requireContributorAccess(role, {
    roles: ['pretre', 'moderateur', 'super'],
    nextPath: '/c/intentions',
  })

  const payload = await getPayload({ config })
  const [approvedRes, pendingRes] = await Promise.all([
    payload.find({
      collection: 'intentions-priere',
      where: { statut: { equals: 'approved' } },
      sort: '-createdAt',
      limit: APPROVED_LIMIT,
      depth: 0,
      overrideAccess: true,
    }),
    payload.count({
      collection: 'intentions-priere',
      where: { statut: { equals: 'pending' } },
      overrideAccess: true,
    }),
  ])

  const approved: ApprovedIntention[] = approvedRes.docs.map((doc) => ({
    id: String(doc.id),
    texte: doc.texte,
    author: doc.anonyme ? null : (doc.prenom ?? null),
    createdAt: doc.createdAt,
  }))

  return (
    <CFrame>
      <CTopBar
        role={uiRole}
        back="/c"
        title="Intentions de prière"
        subtitle={`${approved.length} approuvée${approved.length > 1 ? 's' : ''}`}
      />

      <div className="c-scroll" style={{ paddingBottom: 110 }}>
        <DemoBanner />
        <IntentionsTabs
          pendingCount={pendingRes.totalDocs}
          approved={approved}
          roleParam={roleQS ? uiRole : ''}
        />
      </div>

      <CNavbar active="moderation" role={uiRole} badge={{}} />
    </CFrame>
  )
}
