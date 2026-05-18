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
  const allCards = missionCards

  return (
    <>
      {/* AppBar */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: 12,
          padding: '8px 12px 12px',
          minHeight: 48,
        }}
      >
        <div style={{ flex: 1, minWidth: 0 }}>
          <h1 style={{ fontSize: 16, fontWeight: 600, lineHeight: 1.2, margin: 0 }}>Bénévolat</h1>
          <div style={{ fontSize: 12, color: 'var(--c-text-muted)' }}>
            {missions.length} mission{missions.length !== 1 ? 's' : ''} ouverte
            {missions.length !== 1 ? 's' : ''}
          </div>
        </div>
        <I.filter size={20} color="var(--c-text-muted)" aria-label="Filtrer" />
      </div>

      {/* Category chips */}
      <Suspense fallback={<div style={{ height: 38, padding: '10px 16px 0' }} />}>
        <CategoryChips />
      </Suspense>

      {/* Content */}
      <div style={{ paddingBottom: 90 }}>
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
                  <span
                    style={{
                      fontSize: 10.5,
                      fontWeight: 600,
                      letterSpacing: '0.12em',
                      textTransform: 'uppercase',
                      color: 'var(--c-text-muted)',
                    }}
                  >
                    Urgent
                  </span>
                </div>
                <div style={{ padding: '0 16px' }}>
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

            {/* Section toutes les missions */}
            <div
              style={{
                display: 'flex',
                alignItems: 'baseline',
                justifyContent: 'space-between',
                padding: '20px 16px 8px',
              }}
            >
              <span
                style={{
                  fontSize: 10.5,
                  fontWeight: 600,
                  letterSpacing: '0.12em',
                  textTransform: 'uppercase',
                  color: 'var(--c-text-muted)',
                }}
              >
                Toutes les missions
              </span>
            </div>
            <div style={{ padding: '0 16px 24px' }}>
              {allCards.map(({ mission, nbEngages, isUserVolunteer }) => (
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
        )}
      </div>
    </>
  )
}
