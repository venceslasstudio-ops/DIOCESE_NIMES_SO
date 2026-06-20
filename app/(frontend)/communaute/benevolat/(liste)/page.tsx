import type { Metadata } from 'next'
import { Suspense } from 'react'

import { getMissions } from '@/lib/missions/get-missions'
import { getCurrentUser } from '@/lib/auth/getCurrentUser'
import { countVolontaires } from '@/lib/missions/count-volontaires'
import { isUserVolunteerForMission } from '@/lib/missions/is-volunteer'
import { MissionCardCanvas } from '@/components/communaute/benevolat/mission-card-canvas'
import { EmptyBenevolat } from '@/components/communaute/benevolat/empty-benevolat'
import { CategoryChips } from '@/components/communaute/benevolat/category-chips'
import { I } from '@/components/design-system/primitives'

export const dynamic = 'force-dynamic'

export const revalidate = 1800

export const metadata: Metadata = {
  title: 'Bénévolat — Missions paroissiales de Nîmes Sud-Ouest',
}

interface Props {
  searchParams: Promise<Record<string, string | string[] | undefined>>
}

export default async function BenevolatPage({ searchParams }: Props) {
  const params = await searchParams
  const paroisseSlug = typeof params.paroisse === 'string' ? params.paroisse : undefined
  const statutFilter = typeof params.statut === 'string' ? params.statut : undefined
  const categorieFilter = typeof params.categorie === 'string' ? params.categorie : undefined

  const [missions, user] = await Promise.all([
    getMissions({
      paroisseSlug: paroisseSlug ?? null,
      statut: statutFilter as 'toutes' | 'ouverte' | 'urgente' | undefined,
      categorie: categorieFilter ?? null,
    }),
    getCurrentUser(),
  ])

  const missionCards = await Promise.all(
    missions.map(async (mission) => {
      const [nbEngages, isUserVolunteer] = await Promise.all([
        countVolontaires(mission.id),
        user ? isUserVolunteerForMission(mission.id, user.id) : false,
      ])
      return { mission, nbEngages, isUserVolunteer }
    }),
  )

  const urgentCards = missionCards.filter((m) => m.mission.urgence === 'urgente')
  // Skip urgent items in the main list — they're already spotlighted above.
  // Was: full list (which made each urgent mission appear twice on the page).
  const otherCards = missionCards.filter((m) => m.mission.urgence !== 'urgente')

  return (
    <>
      {/* AppBar */}
      <div
        style={{
          display: 'flex',
          alignItems: 'flex-end',
          gap: 12,
          padding: '12px 16px 14px',
        }}
      >
        <div style={{ flex: 1, minWidth: 0 }}>
          <h1
            style={{
              fontFamily: 'var(--ff-display)',
              fontSize: 'clamp(26px, 7vw, 32px)',
              fontWeight: 500,
              lineHeight: 1.0,
              letterSpacing: '-0.025em',
              color: 'var(--c-text)',
              margin: 0,
            }}
          >
            Bénévolat
          </h1>
          <div
            style={{
              fontSize: 13,
              color: 'var(--c-text-muted)',
              marginTop: 6,
              lineHeight: 1.5,
            }}
          >
            {missions.length} mission{missions.length !== 1 ? 's' : ''} ouverte
            {missions.length !== 1 ? 's' : ''} pour faire vivre nos paroisses.
          </div>
        </div>
        <I.filter size={20} color="var(--c-text-muted)" aria-label="Filtrer" />
      </div>

      {/* Category chips */}
      <Suspense fallback={<div style={{ height: 38, padding: '10px 16px 0' }} />}>
        <CategoryChips />
      </Suspense>

      {/* Content — conteneur centré pour éviter les cartes étirées en desktop */}
      <div style={{ paddingBottom: 90, maxWidth: 1100, marginInline: 'auto' }}>
        {missionCards.length === 0 ? (
          <EmptyBenevolat />
        ) : (
          <>
            {/* Section urgentes */}
            {urgentCards.length > 0 ? (
              <>
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'baseline',
                    justifyContent: 'space-between',
                    padding: '20px 16px 8px',
                  }}
                >
                  <h2
                    style={{
                      fontFamily: 'var(--ff-display)',
                      fontSize: 22,
                      fontWeight: 500,
                      letterSpacing: '-0.015em',
                      color: 'var(--c-rouge)',
                      margin: 0,
                    }}
                  >
                    À pourvoir vite
                  </h2>
                </div>
                <div className="list-2col-lg" style={{ padding: '0 16px' }}>
                  {urgentCards.map(({ mission, nbEngages, isUserVolunteer }) => (
                    <MissionCardCanvas
                      key={mission.id}
                      mission={mission}
                      nbEngages={nbEngages}
                      isUserVolunteer={isUserVolunteer}
                      userRole={user?.role ?? null}
                    />
                  ))}
                </div>
              </>
            ) : null}

            {/* Other missions — excludes the urgent ones already spotlighted above */}
            {otherCards.length > 0 ? (
              <>
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'baseline',
                    justifyContent: 'space-between',
                    padding: '28px 16px 10px',
                  }}
                >
                  <h2
                    style={{
                      fontFamily: 'var(--ff-display)',
                      fontSize: 22,
                      fontWeight: 500,
                      letterSpacing: '-0.015em',
                      color: 'var(--c-text)',
                      margin: 0,
                    }}
                  >
                    {urgentCards.length > 0 ? 'Autres missions' : 'Missions ouvertes'}
                  </h2>
                </div>
                <div className="list-2col-lg" style={{ padding: '0 16px 24px' }}>
                  {otherCards.map(({ mission, nbEngages, isUserVolunteer }) => (
                    <MissionCardCanvas
                      key={mission.id}
                      mission={mission}
                      nbEngages={nbEngages}
                      isUserVolunteer={isUserVolunteer}
                      userRole={user?.role ?? null}
                    />
                  ))}
                </div>
              </>
            ) : null}
          </>
        )}
      </div>
    </>
  )
}
