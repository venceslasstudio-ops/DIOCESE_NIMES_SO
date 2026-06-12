/* eslint-disable jsx-a11y/aria-role -- la prop "role" est un rôle métier, pas un rôle ARIA */
import { CFrame, CNavbar, CSecH, KpiTile } from '@/components/contributeur/primitives'
import type { ActivityItem, OverviewStats, TodoCounts } from '@/lib/contributeur/dashboard-data'
import { plural } from '@/lib/contributeur/dashboard-format'

import {
  ActivitySection,
  DashboardGreeting,
  DashboardTopBar,
  PublishSection,
  TodoSection,
} from './shared'

export interface DashboardAnalyticsProps {
  firstName: string | null
  alertCount: number
  todo: TodoCounts
  overview: OverviewStats
  activity: ActivityItem[]
}

export function DashboardAnalytics({
  firstName,
  alertCount,
  todo,
  overview,
  activity,
}: DashboardAnalyticsProps) {
  // Même somme que counts.total de l'inbox /c/moderation (badge dock cohérent).
  const moderationCount =
    todo.signalements + todo.commentaires + todo.intentions + todo.verifications
  const totalTodo = todo.brouillonsAValider + moderationCount

  const overviewTiles = [
    {
      label: 'Annonces publiées',
      value: overview.annoncesPubliees,
      accent: 'var(--c-primary)',
    },
    {
      label: 'Événements à venir',
      value: overview.evenementsAVenir,
      accent: 'var(--c-primary)',
    },
    {
      label: 'Comptes vérifiés',
      value: overview.comptesVerifies,
      accent: 'var(--c-success)',
    },
    {
      label: 'Signalements résolus',
      value: overview.ticketsResolus30j,
      sub: '30 derniers jours',
      accent: 'var(--c-tertiary)',
    },
  ].filter((t) => t.value > 0)

  return (
    <CFrame>
      <DashboardTopBar role="super" name={firstName} alertCount={alertCount} />

      <div className="c-scroll">
        <DashboardGreeting
          role="super"
          firstName={firstName}
          intro={
            totalTodo > 0 ? (
              <>
                <strong style={{ color: 'var(--c-text)' }}>{plural(totalTodo, 'élément')}</strong> à
                traiter sur l&apos;ensemble paroissial Nîmes Sud-Ouest.
              </>
            ) : (
              <>Tout est à jour sur l&apos;ensemble paroissial Nîmes Sud-Ouest.</>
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

        <CSecH title="Vue d'ensemble" />
        {overviewTiles.length === 0 ? (
          <p className="body-sm" style={{ padding: '0 16px' }}>
            Les statistiques apparaîtront ici dès les premières publications.
          </p>
        ) : (
          <div
            style={{
              padding: '0 16px',
              display: 'grid',
              gridTemplateColumns: '1fr 1fr',
              gap: 8,
            }}
          >
            {overviewTiles.map((t) => (
              <KpiTile
                key={t.label}
                label={t.label}
                value={String(t.value)}
                sub={t.sub}
                accent={t.accent}
              />
            ))}
          </div>
        )}

        <ActivitySection
          items={activity}
          title="Activité récente"
          emptyHint="Les dernières publications de l'ensemble paroissial apparaîtront ici."
        />
        <div style={{ height: 24 }} />
      </div>

      <CNavbar
        active="accueil"
        role="super"
        badge={{ moderation: moderationCount, contenu: todo.brouillonsAValider }}
      />
    </CFrame>
  )
}
