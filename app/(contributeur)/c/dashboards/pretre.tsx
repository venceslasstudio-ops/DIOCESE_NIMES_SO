/* eslint-disable jsx-a11y/aria-role -- la prop "role" est un rôle métier, pas un rôle ARIA */
import { CFrame, CNavbar } from '@/components/contributeur/primitives'
import type { ActivityItem, TodoCounts } from '@/lib/contributeur/dashboard-data'
import { plural } from '@/lib/contributeur/dashboard-format'

import {
  ActivitySection,
  DashboardGreeting,
  DashboardTopBar,
  PublishSection,
  TodoSection,
} from './shared'

export interface DashboardPretreProps {
  firstName: string | null
  alertCount: number
  todo: TodoCounts
  activity: ActivityItem[]
}

export function DashboardPretre({ firstName, alertCount, todo, activity }: DashboardPretreProps) {
  // Même somme que counts.total de l'inbox /c/moderation (badge dock cohérent).
  const moderationCount =
    todo.signalements + todo.commentaires + todo.intentions + todo.verifications
  const totalTodo = todo.brouillonsAValider + moderationCount

  return (
    <CFrame>
      <DashboardTopBar role="pretre" name={firstName} alertCount={alertCount} />

      <div className="c-scroll">
        <DashboardGreeting
          role="pretre"
          firstName={firstName}
          intro={
            totalTodo > 0 ? (
              <>
                <strong style={{ color: 'var(--c-text)' }}>{plural(totalTodo, 'élément')}</strong>{' '}
                {totalTodo > 1 ? 'attendent' : 'attend'} votre regard aujourd&apos;hui.
              </>
            ) : (
              <>Tout est à jour. Belle journée à vous.</>
            )
          }
        />

        <TodoSection
          tiles={[
            {
              label: 'Brouillons à valider',
              count: todo.brouillonsAValider,
              href: '/c/contenu?statut=review',
            },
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
            {
              label: 'Inscriptions récentes',
              count: todo.inscriptions7j,
              sub: '7 derniers jours',
              href: '/c/contenu?type=evenement',
            },
          ]}
        />

        <PublishSection types={['annonce', 'homelie', 'evenement']} />

        <ActivitySection
          items={activity}
          emptyHint="Vos prochaines publications apparaîtront ici. Appuyez sur Publier pour commencer."
        />
        <div style={{ height: 24 }} />
      </div>

      <CNavbar
        active="accueil"
        role="pretre"
        badge={{ moderation: moderationCount, contenu: todo.brouillonsAValider }}
      />
    </CFrame>
  )
}
