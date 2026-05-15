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

  const placesRestantes =
    mission.nbVolontairesMin !== null && mission.nbVolontairesMin !== undefined
      ? Math.max(0, mission.nbVolontairesMin - nbEngages)
      : null

  const isUrgent = mission.urgence === 'urgente'
  const catLabel = CATEGORIE_LABELS[mission.categoriemission] ?? mission.categoriemission

  return (
    <article
      style={{
        background: 'var(--c-surface)',
        border: '1px solid var(--c-border)',
        borderRadius: 'var(--r-4)',
        padding: 14,
        marginBottom: 10,
      }}
    >
      {/* Row meta */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 8 }}>
        <span
          style={{
            display: 'inline-block',
            width: 8,
            height: 8,
            borderRadius: '50%',
            background: paroisseColor,
            flexShrink: 0,
          }}
        />
        {paroisseLabel ? (
          <span style={{ fontSize: 11.5, color: 'var(--c-text-muted)' }}>{paroisseLabel}</span>
        ) : null}
        <span style={{ flex: 1 }} />
        {isUrgent ? (
          <span
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 4,
              padding: '2px 7px',
              borderRadius: 2,
              fontSize: 10.5,
              fontWeight: 600,
              letterSpacing: '0.04em',
              textTransform: 'uppercase',
              background: 'var(--c-rouge-soft)',
              color: 'var(--c-urgent)',
            }}
          >
            Urgent
          </span>
        ) : null}
        <span
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: 4,
            padding: '2px 7px',
            borderRadius: 2,
            fontSize: 10.5,
            fontWeight: 600,
            letterSpacing: '0.04em',
            textTransform: 'uppercase',
            background: 'var(--c-neutral-100)',
            color: 'var(--c-text-secondary)',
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

      {/* Footer */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          marginTop: 12,
        }}
      >
        <span style={{ fontSize: 12, color: 'var(--c-text-secondary)' }}>
          {placesRestantes !== null ? (
            <>
              <strong>{placesRestantes}</strong> place{placesRestantes !== 1 ? 's' : ''} restante
              {placesRestantes !== 1 ? 's' : ''}
            </>
          ) : (
            <>
              <strong>{nbEngages}</strong> engagé{nbEngages !== 1 ? 's' : ''}
            </>
          )}
        </span>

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
