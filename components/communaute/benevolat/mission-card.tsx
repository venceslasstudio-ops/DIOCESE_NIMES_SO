import Link from 'next/link'
import { AlertCircle, Calendar, Users } from 'lucide-react'
import { cn } from '@/lib/utils/cn'
import type { Mission, Paroisse } from '@/payload-types'
import { MissionCta } from './mission-cta'
import { paroisseColor } from '../../../lib/paroisses/colors'

const CATEGORIE_LABELS: Record<string, string> = {
  'eucharistie-malades': 'Eucharistie malades',
  nettoyage: 'Nettoyage',
  accueil: 'Accueil',
  'animation-liturgique': 'Animation liturgique',
  jardinage: 'Jardinage',
  'aide-administrative': 'Aide administrative',
  transport: 'Transport',
  'animation-enfants': 'Animation enfants',
  kermesse: 'Kermesse',
  informatique: 'Informatique',
  autre: 'Autre',
}

interface Props {
  mission: Mission
  nbEngages: number
  isUserVolunteer: boolean
  userRole?: string | null
  /** Pré-calculé côté serveur si besoin ; sinon on lit mission.nbVolontairesMax. */
  nbVolontairesMax?: number | null
}

function resolveParoisse(p: Mission['paroisse']): Paroisse | null {
  if (!p || typeof p === 'number') return null
  return p
}

export function MissionCard({
  mission,
  nbEngages,
  isUserVolunteer,
  userRole,
  nbVolontairesMax: nbVolontairesMaxProp,
}: Props) {
  const paroisse = resolveParoisse(mission.paroisse)
  const placesRestantes = mission.nbVolontairesMin
    ? Math.max(0, mission.nbVolontairesMin - nbEngages)
    : null

  // Badge de capacité : utilise nbVolontairesMax (cap absolu).
  // On préfère la prop si fournie, sinon on lit depuis mission.
  const capaciteMax = nbVolontairesMaxProp ?? mission.nbVolontairesMax ?? null

  const competences = Array.isArray(mission.competences)
    ? mission.competences
        .map((c) => (c as { competence?: string }).competence)
        .filter((c): c is string => typeof c === 'string')
    : []

  const hasDates = Boolean(mission.dateDebut) || Boolean(mission.dateFin)

  return (
    <article
      className={cn(
        'border-border bg-card hover:border-primary/40 flex flex-col rounded-xl border p-4 transition-colors',
        mission.urgence === 'urgente' && 'border-destructive border-2',
      )}
    >
      {mission.urgence === 'urgente' ? (
        <span className="text-destructive mb-2 inline-flex items-center gap-1 text-xs font-semibold">
          <AlertCircle size={12} />
          URGENT
        </span>
      ) : null}

      <div className="mb-2 flex flex-wrap items-center gap-2">
        <span className="bg-primary/10 text-primary inline-flex rounded-full px-2.5 py-0.5 text-xs font-medium">
          {CATEGORIE_LABELS[mission.categoriemission] ?? mission.categoriemission}
        </span>
        {paroisse ? (
          <span
            className="inline-flex rounded-full px-2.5 py-0.5 text-xs font-medium"
            style={{
              backgroundColor: paroisse.couleur ? `${paroisse.couleur}20` : '#E5E7EB',
              color: paroisseColor(paroisse.slug) ?? 'var(--c-text-secondary)',
            }}
          >
            {paroisse.nomCourt ?? paroisse.nom}
          </span>
        ) : null}
        {capaciteMax !== null ? (
          <span
            className="bg-muted text-muted-foreground inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs"
            aria-label={`${String(nbEngages)} sur ${String(capaciteMax)} places prises`}
          >
            <Users size={11} aria-hidden="true" />
            {String(nbEngages)}/{String(capaciteMax)} places
          </span>
        ) : null}
      </div>

      <h3 className="text-foreground mb-1 text-lg font-semibold">
        {mission.slug ? (
          <Link
            href={`/communaute/benevolat/${mission.slug}`}
            className="hover:text-primary transition-colors"
          >
            {mission.titre}
          </Link>
        ) : (
          <span>{mission.titre}</span>
        )}
      </h3>

      {hasDates ? (
        <p className="text-muted-foreground mb-2 flex items-center gap-1 text-sm">
          <Calendar size={14} />
          {mission.dateDebut ? new Date(mission.dateDebut).toLocaleDateString('fr-FR') : ''}
          {mission.dateFin ? ` → ${new Date(mission.dateFin).toLocaleDateString('fr-FR')}` : ''}
        </p>
      ) : null}

      {competences.length > 0 ? (
        <div className="mb-3 flex flex-wrap gap-1">
          {competences.map((c) => (
            <span
              key={c}
              className="bg-muted text-muted-foreground inline-flex rounded-full px-2 py-0.5 text-xs"
            >
              {c}
            </span>
          ))}
        </div>
      ) : null}

      <div className="mt-auto flex items-center justify-between pt-3">
        {mission.nbVolontairesMin !== undefined && mission.nbVolontairesMin !== null ? (
          <span className="text-muted-foreground flex items-center gap-1 text-sm">
            <Users size={14} />
            {placesRestantes !== null
              ? `${String(nbEngages)} / ${String(mission.nbVolontairesMin)} — ${String(placesRestantes)} place${placesRestantes > 1 ? 's' : ''} restante${placesRestantes > 1 ? 's' : ''}`
              : `${String(nbEngages)} engagé${nbEngages > 1 ? 's' : ''}`}
          </span>
        ) : (
          <span className="text-muted-foreground flex items-center gap-1 text-sm">
            <Users size={14} />
            {String(nbEngages)} engagé{nbEngages > 1 ? 's' : ''}
          </span>
        )}

        <MissionCta
          missionId={mission.id}
          statut={mission.statut}
          urgence={mission.urgence}
          isUserVolunteer={isUserVolunteer}
          userRole={userRole}
          categoriemission={mission.categoriemission}
          paroisseSlug={paroisse?.slug ?? ''}
          nbEngages={nbEngages}
          nbVolontairesMax={mission.nbVolontairesMax ?? null}
        />
      </div>
    </article>
  )
}
