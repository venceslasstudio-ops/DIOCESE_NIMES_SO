import { notFound } from 'next/navigation'
import type { Metadata } from 'next'

import { getMissionBySlug, getMissions } from '@/lib/missions/get-missions'
import { countVolontaires } from '@/lib/missions/count-volontaires'
import { isUserVolunteerForMission } from '@/lib/missions/is-volunteer'
import { getCurrentUser } from '@/lib/auth/getCurrentUser'
import { sanitizeLexicalToHtml } from '@/lib/annonces/lexical-sanitize'
import { MissionCta } from '@/components/communaute/benevolat/mission-cta'
import { Calendar, Users, AlertCircle } from 'lucide-react'

export const revalidate = 300

export async function generateStaticParams() {
  const missions = await getMissions({})
  return missions
    .filter((m) => m.slug)
    .map((m) => ({ slug: m.slug }))
    .filter((m): m is { slug: string } => typeof m.slug === 'string')
}

interface Props {
  params: Promise<{ slug: string }>
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params
  const mission = await getMissionBySlug(slug)
  if (!mission) return { title: 'Mission introuvable' }
  return {
    title: `${mission.titre} — Bénévolat`,
  }
}

export default async function MissionDetailPage({ params }: Props) {
  const { slug } = await params
  const mission = await getMissionBySlug(slug)

  if (!mission) notFound()
  if (mission.statut === 'annulee' || mission.statut === 'terminee') notFound()

  const user = await getCurrentUser()
  const [nbEngages, isUserVolunteer] = await Promise.all([
    countVolontaires(mission.id),
    user ? isUserVolunteerForMission(mission.id, user.id) : false,
  ])

  const paroisse = typeof mission.paroisse === 'object' ? mission.paroisse : null

  const descriptionHtml = mission.description
     
    ? sanitizeLexicalToHtml(mission.description)
    : ''

  const competences = Array.isArray(mission.competences)
    ? mission.competences
        .map((c) => (c as { competence?: string }).competence)
        .filter((c): c is string => typeof c === 'string')
    : []

  return (
    <section className="mx-auto max-w-3xl px-4 py-8">
      <div className="mb-6">
        {mission.urgence === 'urgente' ? (
          <span className="text-destructive mb-2 inline-flex items-center gap-1 text-sm font-semibold">
            <AlertCircle size={14} />
            MISSION URGENTE
          </span>
        ) : null}
        <h1 className="text-foreground text-2xl font-bold">{mission.titre}</h1>
        {paroisse ? (
          <p className="text-muted-foreground mt-1">
            Paroisse {paroisse.nomCourt ?? paroisse.nom}
          </p>
        ) : null}
      </div>

      <div className="border-border bg-card mb-6 rounded-xl border p-4">
        <div className="mb-4 flex flex-wrap gap-4 text-sm">
          {!!mission.dateDebut || !!mission.dateFin ? (
            <span className="text-muted-foreground flex items-center gap-1">
              <Calendar size={14} />
              {mission.dateDebut ? new Date(mission.dateDebut).toLocaleDateString('fr-FR') : ''}
              {mission.dateFin ? ` → ${new Date(mission.dateFin).toLocaleDateString('fr-FR')}` : ''}
            </span>
          ) : null}
          <span className="text-muted-foreground flex items-center gap-1">
            <Users size={14} />
            {nbEngages} personne{nbEngages > 1 ? 's' : ''} engagée{nbEngages > 1 ? 's' : ''}
          </span>
        </div>

        {competences.length > 0 ? (
          <div className="mb-4 flex flex-wrap gap-2">
            {competences.map((c) => (
              <span key={c} className="bg-muted text-muted-foreground inline-flex rounded-full px-3 py-1 text-sm">
                {c}
              </span>
            ))}
          </div>
        ) : null}

        {descriptionHtml ? (
          <div
            className="prose prose-sm dark:prose-invert max-w-none"
            dangerouslySetInnerHTML={{ __html: descriptionHtml }}
          />
        ) : null}

        {user && mission.contactNom ? (
          <p className="text-muted-foreground mt-4 text-sm">
            Contact organisateur : {mission.contactNom}
          </p>
        ) : null}
      </div>

      <MissionCta
        missionId={mission.id}
        statut={mission.statut ?? 'ouverte'}
        urgence={mission.urgence ?? 'normale'}
        isUserVolunteer={isUserVolunteer}
        userRole={user?.role ?? null}
        categoriemission={mission.categoriemission}
        paroisseSlug={paroisse?.slug ?? ''}
        nbEngages={nbEngages}
        nbVolontairesMax={mission.nbVolontairesMax ?? null}
      />
    </section>
  )
}
