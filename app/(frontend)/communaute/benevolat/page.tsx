import type { Metadata } from 'next'

import { getMissions } from '@/lib/missions/get-missions'
import { getAllParoisses } from '@/lib/payload/getParoisses'
import { getCurrentUser } from '@/lib/auth/getCurrentUser'
import { countVolontaires } from '@/lib/missions/count-volontaires'
import { isUserVolunteerForMission } from '@/lib/missions/is-volunteer'
import { MissionCard } from '@/components/communaute/benevolat/mission-card'
import { EmptyBenevolat } from '@/components/communaute/benevolat/empty-benevolat'
import { MissionsFilter } from '@/components/communaute/benevolat/missions-filter'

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

  const [missions, paroisses, user] = await Promise.all([
    getMissions({
      paroisseSlug: paroisseSlug ?? null,
      statut: statutFilter as 'toutes' | 'ouverte' | 'urgente' | undefined,
      categorie: categorieFilter ?? null,
    }),
    getAllParoisses(),
    getCurrentUser(),
  ])

  const paroisseOptions = paroisses.map((p) => ({ slug: p.slug, nom: p.nomCourt ?? p.nom }))

  // Pré-calculer nbEngages et isUserVolunteer côté serveur (pas de .map(async) dans JSX)
  const missionCards = await Promise.all(
    missions.map(async (mission) => {
      const [nbEngages, isUserVolunteer] = await Promise.all([
        countVolontaires(mission.id),
        user ? isUserVolunteerForMission(mission.id, user.id) : false,
      ])
      return { mission, nbEngages, isUserVolunteer }
    }),
  )

  return (
    <section className="mx-auto max-w-5xl px-4 py-8">
      <h1 className="text-foreground mb-2 text-2xl font-bold">Missions de bénévolat</h1>
      <p className="text-muted-foreground mb-6">
        Contribuez concrètement à la vie paroissiale en rejoignant une mission.
      </p>

      <MissionsFilter paroisses={paroisseOptions} />

      {missionCards.length === 0 ? (
        <EmptyBenevolat />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {missionCards.map(({ mission, nbEngages, isUserVolunteer }) => (
            <MissionCard
              key={mission.id}
              mission={mission}
              nbEngages={nbEngages}
              isUserVolunteer={isUserVolunteer}
              userRole={user?.role ?? null}
            />
          ))}
        </div>
      )}
    </section>
  )
}
