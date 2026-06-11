/* eslint-disable jsx-a11y/aria-role -- la prop "role" est un rôle métier, pas un rôle ARIA */
import { CFrame, CNavbar } from '@/components/contributeur/primitives'
import type { ActivityItem, MyPendingCounts } from '@/lib/contributeur/dashboard-data'
import { plural } from '@/lib/contributeur/dashboard-format'

import {
  ActivitySection,
  DashboardGreeting,
  DashboardTopBar,
  PublishSection,
  TodoSection,
} from './shared'

export interface DashboardContributeurProps {
  firstName: string | null
  alertCount: number
  parishLabel: string | null
  myPending: MyPendingCounts
  activity: ActivityItem[]
}

export function DashboardContributeur({
  firstName,
  alertCount,
  parishLabel,
  myPending,
  activity,
}: DashboardContributeurProps) {
  const { enValidation, brouillons } = myPending
  const hasPending = enValidation > 0 || brouillons > 0

  return (
    <CFrame>
      <DashboardTopBar role="contributeur" name={firstName} alertCount={alertCount} />

      <div className="c-scroll">
        <DashboardGreeting
          role="contributeur"
          firstName={firstName}
          meta={
            parishLabel ? (
              <span style={{ fontSize: 10.5, color: 'var(--c-text-muted)' }}>· {parishLabel}</span>
            ) : null
          }
          intro={
            hasPending ? (
              <>
                {enValidation > 0 ? (
                  <>
                    <strong style={{ color: 'var(--c-text)' }}>
                      {plural(enValidation, 'contenu')}
                    </strong>{' '}
                    en attente de validation
                  </>
                ) : null}
                {enValidation > 0 && brouillons > 0 ? ' et ' : null}
                {brouillons > 0 ? (
                  <>
                    <strong style={{ color: 'var(--c-text)' }}>
                      {plural(brouillons, 'brouillon')}
                    </strong>{' '}
                    à reprendre
                  </>
                ) : null}
                . Merci pour votre engagement.
              </>
            ) : (
              <>Envie de partager quelque chose avec la communauté aujourd&apos;hui ?</>
            )
          }
        />

        <TodoSection
          tiles={[
            {
              label: 'En attente de validation',
              count: enValidation,
              href: '/c/contenu?statut=review',
            },
            {
              label: 'Brouillons à reprendre',
              count: brouillons,
              href: '/c/contenu?statut=draft',
            },
          ]}
        />

        <PublishSection types={['annonce', 'evenement']} />

        <ActivitySection
          items={activity}
          emptyHint="Votre première publication est à un geste. Appuyez sur Publier pour vous lancer."
        />
        <div style={{ height: 24 }} />
      </div>

      <CNavbar active="accueil" role="contributeur" badge={{ contenu: brouillons }} />
    </CFrame>
  )
}
