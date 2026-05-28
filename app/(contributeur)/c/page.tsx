import { redirect } from 'next/navigation'

import { DashboardPretre } from './dashboards/pretre'
import { DashboardContributeur } from './dashboards/contributeur'
import { DashboardModerateur } from './dashboards/moderateur'
import { DashboardAnalytics } from './dashboards/analytics'

export const dynamic = 'force-dynamic'

type Role = 'pretre' | 'contributeur' | 'moderateur' | 'super'

export default async function ContributeurDashboardPage({
  searchParams,
}: {
  searchParams: Promise<{ role?: string }>
}) {
  const params = await searchParams
  const raw = params.role ?? 'pretre'
  const allowed: Role[] = ['pretre', 'contributeur', 'moderateur', 'super']
  if (!allowed.includes(raw as Role)) {
    redirect('/c?role=pretre')
  }
  const role = raw as Role
  switch (role) {
    case 'pretre':
      return <DashboardPretre />
    case 'contributeur':
      return <DashboardContributeur />
    case 'moderateur':
      return <DashboardModerateur />
    case 'super':
      return <DashboardAnalytics />
  }
}
