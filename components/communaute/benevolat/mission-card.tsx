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

  // Objectif de bénévoles : on vise nbVolontairesMin (le besoin réel),
  // à défaut le cap absolu nbVolontairesMax.
  const capaciteMax = nbVolontairesMaxProp ?? mission.nbVolontairesMax ?? null
  const target = mission.nbVolontairesMin ?? capaciteMax ?? null
  const placesRestantes = target !== null ? Math.max(0, target - nbEngages) : null
  const ratio = target && target > 0 ? Math.min(1, nbEngages / target) : null
  const isComplet = placesRestantes === 0 && target !== null
  const isPresqueComplet = placesRestantes !== null && placesRestantes <= 1 && !isComplet
  const isUrgente = mission.urgence === 'urgente'

  // Couleur de jauge : sémantique de remplissage (complète = apaisée,
  // urgente ou presque pleine = chaude, sinon couleur de paroisse).
  const gaugeColor = isComplet
    ? '#16a34a'
    : isUrgente
      ? 'var(--c-danger, #dc2626)'
      : isPresqueComplet
        ? '#d97706'
        : ((paroisse ? paroisseColor(paroisse.slug) : undefined) ?? 'var(--c-action, #0B1220)')

  const competences = Array.isArray(mission.competences)
    ? mission.competences
        .map((c) => (c as { competence?: string }).competence)
        .filter((c): c is string => typeof c === 'string')
    : []

  const hasDates = Boolean(mission.dateDebut) || Boolean(mission.dateFin)

  return (
    <article
      className={cn(
        'tap border-border bg-card hover:border-primary/40 flex flex-col rounded-xl border p-4',
        isUrgente && 'border-destructive border-2',
      )}
    >
      {isUrgente ? (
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
              className="inline-flex rounded-full bg-zinc-100 px-2 py-0.5 text-xs text-zinc-600"
            >
              {c}
            </span>
          ))}
        </div>
      ) : null}

      {/* Jauge de places — donne à chaque carte un poids visuel propre
          selon son remplissage (vide = besoin, pleine = apaisée). */}
      {ratio !== null && target !== null ? (
        <div className="mt-auto pt-3">
          <div className="mb-1.5 flex items-baseline justify-between text-sm">
            <span
              className="inline-flex items-center gap-1.5 font-medium"
              style={{ color: gaugeColor }}
            >
              <Users size={14} aria-hidden="true" />
              {String(nbEngages)} / {String(target)} bénévoles
            </span>
            <span
              className="text-xs font-semibold"
              style={{ color: isComplet ? '#16a34a' : 'var(--c-text-secondary)' }}
            >
              {isComplet
                ? 'Au complet'
                : `${String(placesRestantes)} place${(placesRestantes ?? 0) > 1 ? 's' : ''} libre${(placesRestantes ?? 0) > 1 ? 's' : ''}`}
            </span>
          </div>
          <div
            className="h-1.5 w-full overflow-hidden rounded-full bg-zinc-100"
            role="progressbar"
            aria-valuenow={nbEngages}
            aria-valuemin={0}
            aria-valuemax={target}
            aria-label={`${String(nbEngages)} bénévoles sur ${String(target)}`}
          >
            <div
              className="h-full rounded-full transition-[width] duration-500"
              style={{ width: `${String(Math.round(ratio * 100))}%`, backgroundColor: gaugeColor }}
            />
          </div>
        </div>
      ) : (
        <div className="mt-auto pt-3">
          <span
            className="flex items-center gap-1.5 text-sm"
            style={{ color: 'var(--c-text-secondary)' }}
          >
            <Users size={14} aria-hidden="true" />
            {String(nbEngages)} engagé{nbEngages > 1 ? 's' : ''}
          </span>
        </div>
      )}

      <div className="mt-3 flex items-center justify-end border-t border-zinc-100 pt-3">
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
