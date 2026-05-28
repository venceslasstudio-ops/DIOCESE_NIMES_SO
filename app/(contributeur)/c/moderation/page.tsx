import { DashboardModerateur } from '../dashboards/moderateur'

export const dynamic = 'force-dynamic'

export const metadata = { title: 'Modération' }

export default function ModerationHubPage() {
  return <DashboardModerateur />
}
