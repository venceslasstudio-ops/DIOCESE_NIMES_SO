/* eslint-disable jsx-a11y/aria-role -- la prop "role" est un rôle métier, pas un rôle ARIA */
import { CFrame, CNavbar } from '@/components/contributeur/primitives'
import type { ActivityItem, TodoCounts } from '@/lib/contributeur/dashboard-data'
import { plural } from '@/lib/contributeur/dashboard-format'

import { ActivitySection, DashboardGreeting, DashboardTopBar, TodoSection } from './shared'

export interface DashboardModerateurProps {
  firstName: string | null
  alertCount: number
  todo: TodoCounts
  activity: ActivityItem[]
}

export function DashboardModerateur({
  firstName,
  alertCount,
  todo,
  activity,
}: DashboardModerateurProps) {
  // Même somme que counts.total de l'inbox /c/moderation (badge dock cohérent).
  const moderationCount =
    todo.signalements + todo.commentaires + todo.intentions + todo.verifications

  return (
    <CFrame>
      <DashboardTopBar role="moderateur" name={firstName} alertCount={alertCount} />

      <div className="c-scroll">
        <DashboardGreeting
          role="moderateur"
          firstName={firstName}
          intro={
            moderationCount > 0 ? (
              <>
                <strong style={{ color: 'var(--c-text)' }}>
                  {plural(moderationCount, 'élément')}
                </strong>{' '}
                {moderationCount > 1 ? 'attendent' : 'attend'} votre regard dans la file de
                modération.
              </>
            ) : (
              <>La file de modération est vide. Merci pour votre vigilance.</>
            )
          }
        />

        <TodoSection
          tiles={[
            {
              label: 'Signalements',
              count: todo.signalements,
              href: '/c/moderation?type=signalements',
              urgent: true,
            },
            {
              label: 'Commentaires à relire',
              count: todo.commentaires,
              href: '/c/moderation?type=commentaires',
            },
            {
              label: 'Intentions en attente',
              count: todo.intentions,
              href: '/c/moderation?type=intentions',
            },
            {
              label: 'Comptes à vérifier',
              count: todo.verifications,
              href: '/c/moderation?type=verifications',
            },
          ]}
        />

        {/* Pas de section Publier : le rôle modérateur ne publie pas. */}
        <ActivitySection items={activity} />
        <div style={{ height: 24 }} />
      </div>

      <CNavbar active="accueil" role="moderateur" badge={{ moderation: moderationCount }} />
    </CFrame>
  )
}
