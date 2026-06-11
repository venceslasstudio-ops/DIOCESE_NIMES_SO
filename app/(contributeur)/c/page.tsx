import { redirect } from 'next/navigation'
import { getPayload } from 'payload'
import config from '@payload-config'

import { getCurrentUser } from '@/lib/auth/getCurrentUser'
import { getEnv } from '@/lib/env'
import {
  getMyActivity,
  getMyPendingCounts,
  getOverviewStats,
  getTodoCounts,
  getUnreadAlertsCount,
} from '@/lib/contributeur/dashboard-data'
import { firstNameOf } from '@/lib/contributeur/dashboard-format'
import type { Role } from '@/components/contributeur/primitives'
import type { Paroisse, Utilisateur } from '@/payload-types'

import { DashboardPretre } from './dashboards/pretre'
import { DashboardContributeur } from './dashboards/contributeur'
import { DashboardModerateur } from './dashboards/moderateur'
import { DashboardAnalytics } from './dashboards/analytics'

export const dynamic = 'force-dynamic'

const ROLE_MAP: Partial<Record<Utilisateur['role'], Role>> = {
  'super-admin': 'super',
  pretre: 'pretre',
  moderateur: 'moderateur',
  contributeur: 'contributeur',
}

const DEMO_ROLES: Role[] = ['pretre', 'contributeur', 'moderateur', 'super']

function parishLabelOf(user: Utilisateur | null): string | null {
  if (!user) return null
  const contrib = (user.paroissesContrib ?? []).filter((p): p is Paroisse => typeof p === 'object')
  if (contrib.length > 0) return contrib.map((p) => p.nomCourt ?? p.nom).join(', ')
  if (user.paroisse && typeof user.paroisse === 'object') {
    return user.paroisse.nomCourt ?? user.paroisse.nom
  }
  return null
}

export default async function ContributeurDashboardPage({
  searchParams,
}: {
  searchParams: Promise<{ role?: string }>
}) {
  const params = await searchParams
  const user = await getCurrentUser()

  let role: Role
  if (user) {
    const mapped = ROLE_MAP[user.role]
    if (!mapped) redirect('/c/connexion')
    role = mapped
  } else {
    // Pas de session : en production on renvoie vers la connexion ;
    // en dev le query param ?role= reste utilisable (mode démo, tests visuels).
    if (getEnv().NODE_ENV === 'production') redirect('/c/connexion')
    const raw = params.role ?? 'pretre'
    if (!DEMO_ROLES.includes(raw as Role)) redirect('/c?role=pretre')
    role = raw as Role
  }

  const payload = await getPayload({ config })
  const firstName = user ? firstNameOf(user.nom) : null
  const auteurId = user?.id

  switch (role) {
    case 'pretre': {
      const [todo, activity, alertCount] = await Promise.all([
        getTodoCounts(payload),
        getMyActivity(payload, { auteurId, includeNonAuthored: true }),
        getUnreadAlertsCount(payload, auteurId),
      ])
      return (
        <DashboardPretre
          firstName={firstName}
          alertCount={alertCount}
          todo={todo}
          activity={activity}
        />
      )
    }
    case 'contributeur': {
      const [myPending, activity, alertCount] = await Promise.all([
        getMyPendingCounts(payload, auteurId),
        getMyActivity(payload, { auteurId }),
        getUnreadAlertsCount(payload, auteurId),
      ])
      return (
        <DashboardContributeur
          firstName={firstName}
          alertCount={alertCount}
          parishLabel={parishLabelOf(user)}
          myPending={myPending}
          activity={activity}
        />
      )
    }
    case 'moderateur': {
      const [todo, activity, alertCount] = await Promise.all([
        getTodoCounts(payload),
        getMyActivity(payload, { auteurId }),
        getUnreadAlertsCount(payload, auteurId),
      ])
      return (
        <DashboardModerateur
          firstName={firstName}
          alertCount={alertCount}
          todo={todo}
          activity={activity}
        />
      )
    }
    case 'super': {
      const [todo, overview, activity, alertCount] = await Promise.all([
        getTodoCounts(payload),
        getOverviewStats(payload),
        getMyActivity(payload, { auteurId, includeNonAuthored: true }),
        getUnreadAlertsCount(payload, auteurId),
      ])
      return (
        <DashboardAnalytics
          firstName={firstName}
          alertCount={alertCount}
          todo={todo}
          overview={overview}
          activity={activity}
        />
      )
    }
  }
}
