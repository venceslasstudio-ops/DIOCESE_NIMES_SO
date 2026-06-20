import Link from 'next/link'
import type { Mission, Paroisse } from '@/payload-types'
import { MissionCta } from './mission-cta'

const CATEGORIE_LABELS: Record<string, string> = {
  'eucharistie-malades': 'Eucharistie malades',
  nettoyage: 'Nettoyage',
  accueil: 'Accueil',
  'animation-liturgique': 'Liturgie',
  jardinage: 'Jardinage',
  'aide-administrative': 'Administratif',
  transport: 'Transport',
  'animation-enfants': 'Caté',
  kermesse: 'Kermesse',
  informatique: 'Informatique',
  autre: 'Autre',
}

// Map paroisse slug → CSS token color
const PAROISSE_COLORS: Record<string, string> = {
  bethleem: 'var(--p-bethleem)',
  'notre-dame-des-enfants': 'var(--p-nde)',
  caissargues: 'var(--p-caissargues)',
  'saint-pierre': 'var(--p-stpierre)',
  'saint-cesaire': 'var(--p-stcesaire)',
}

function resolveParoisse(p: Mission['paroisse']): Paroisse | null {
  if (!p || typeof p === 'number') return null
  return p
}

interface Props {
  mission: Mission
  nbEngages: number
  isUserVolunteer: boolean
  userRole?: string | null
}

export function MissionCardCanvas({ mission, nbEngages, isUserVolunteer, userRole }: Props) {
  const paroisse = resolveParoisse(mission.paroisse)
  const paroisseColor = paroisse?.slug
    ? (PAROISSE_COLORS[paroisse.slug] ?? 'var(--c-text-muted)')
    : 'var(--c-text-muted)'
  const paroisseLabel = paroisse ? (paroisse.nomCourt ?? paroisse.nom) : null

  const competences = Array.isArray(mission.competences)
    ? mission.competences
        .map((c) => (c as { competence?: string }).competence)
        .filter((c): c is string => typeof c === 'string')
    : []

  // Objectif de bénévoles : nbVolontairesMin (le besoin réel), à défaut le cap.
  const target = mission.nbVolontairesMin ?? mission.nbVolontairesMax ?? null
  const placesRestantes = target !== null ? Math.max(0, target - nbEngages) : null
  const ratio = target && target > 0 ? Math.min(1, nbEngages / target) : null
  const isComplet = placesRestantes === 0 && target !== null
  const isPresqueComplet = placesRestantes !== null && placesRestantes <= 1 && !isComplet

  const isUrgent = mission.urgence === 'urgente'
  const catLabel = CATEGORIE_LABELS[mission.categoriemission] ?? mission.categoriemission

  // Couleur de jauge : sémantique de remplissage (pleine = apaisée,
  // urgente/presque pleine = chaude, sinon couleur de paroisse).
  const gaugeColor = isComplet
    ? 'var(--c-success, #16a34a)'
    : isUrgent
      ? 'var(--c-urgent)'
      : isPresqueComplet
        ? '#d97706'
        : paroisseColor

  return (
    <article
      className="tap"
      style={{
        background: 'var(--c-surface)',
        border: '1px solid var(--c-border)',
        borderRadius: 'var(--r-4)',
        padding: 14,
        marginBottom: 10,
      }}
    >
      {/* Row meta : parish dot + name on the left, single category pill on
          the right. Removed the redundant "Urgent" badge — the section
          "À pourvoir vite" above already conveys urgency, stacking two
          badges per card was the anti-pattern. */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 10 }}>
        <span
          style={{
            display: 'inline-block',
            width: 7,
            height: 7,
            borderRadius: '50%',
            background: paroisseColor,
            flexShrink: 0,
          }}
          aria-hidden="true"
        />
        {paroisseLabel ? (
          <span style={{ fontSize: 12, color: 'var(--c-text-muted)' }}>{paroisseLabel}</span>
        ) : null}
        <span style={{ flex: 1 }} />
        <span
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            padding: '3px 9px',
            borderRadius: 'var(--r-pill)',
            fontSize: 11,
            fontWeight: 500,
            background: isUrgent ? 'var(--c-rouge-soft)' : 'var(--c-neutral-100)',
            color: isUrgent ? 'var(--c-urgent)' : 'var(--c-text-secondary)',
          }}
        >
          {catLabel}
        </span>
      </div>

      {/* Titre */}
      <div
        style={{
          fontFamily: 'var(--ff-display)',
          fontSize: 16.5,
          fontWeight: 500,
          lineHeight: 1.25,
        }}
      >
        {mission.slug ? (
          <Link
            href={`/communaute/benevolat/${mission.slug}`}
            style={{ color: 'inherit', textDecoration: 'none' }}
          >
            {mission.titre}
          </Link>
        ) : (
          mission.titre
        )}
      </div>

      {/* Compétences */}
      {competences.length > 0 ? (
        <div style={{ display: 'flex', gap: 6, marginTop: 8, flexWrap: 'wrap' }}>
          {competences.map((c) => (
            <span
              key={c}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 6,
                padding: '3px 8px',
                borderRadius: 9999,
                fontSize: 10.5,
                fontWeight: 500,
                lineHeight: 1,
                background: 'var(--c-neutral-100)',
                color: 'var(--c-text-secondary)',
                border: '1px solid var(--c-border)',
              }}
            >
              {c}
            </span>
          ))}
        </div>
      ) : null}

      {/* Jauge de places — donne à chaque carte un poids visuel propre
          selon son remplissage (vide = besoin, pleine = apaisée). */}
      {ratio !== null && target !== null ? (
        <div style={{ marginTop: 12 }}>
          <div
            style={{
              display: 'flex',
              alignItems: 'baseline',
              justifyContent: 'space-between',
              marginBottom: 6,
              fontSize: 12,
            }}
          >
            <span style={{ color: gaugeColor, fontWeight: 500 }}>
              {nbEngages} / {target} bénévoles
            </span>
            <span
              style={{
                fontSize: 11,
                fontWeight: 600,
                color: isComplet ? 'var(--c-success, #16a34a)' : 'var(--c-text-secondary)',
              }}
            >
              {isComplet
                ? 'Au complet'
                : `${placesRestantes} place${placesRestantes !== 1 ? 's' : ''} libre${placesRestantes !== 1 ? 's' : ''}`}
            </span>
          </div>
          <div
            style={{
              height: 5,
              borderRadius: 9999,
              background: 'var(--c-neutral-100)',
              overflow: 'hidden',
            }}
            role="progressbar"
            aria-valuenow={nbEngages}
            aria-valuemin={0}
            aria-valuemax={target}
            aria-label={`${nbEngages} bénévoles sur ${target}`}
          >
            <div
              style={{
                height: '100%',
                width: `${Math.round(ratio * 100)}%`,
                borderRadius: 9999,
                background: gaugeColor,
                transition: 'width 500ms ease',
              }}
            />
          </div>
        </div>
      ) : null}

      {/* Footer */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: ratio !== null ? 'flex-end' : 'space-between',
          marginTop: 12,
          gap: 8,
        }}
      >
        {ratio === null ? (
          <span style={{ fontSize: 12, color: 'var(--c-text-secondary)' }}>
            <strong>{nbEngages}</strong> engagé{nbEngages !== 1 ? 's' : ''}
          </span>
        ) : null}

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
