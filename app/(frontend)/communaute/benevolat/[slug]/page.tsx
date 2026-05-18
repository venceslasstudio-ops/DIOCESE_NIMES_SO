import { notFound } from 'next/navigation'
import type { Metadata } from 'next'
import Link from 'next/link'

import { getMissionBySlug, getMissions, resolveParoisse } from '@/lib/missions/get-missions'
import { countVolontaires } from '@/lib/missions/count-volontaires'
import { isUserVolunteerForMission } from '@/lib/missions/is-volunteer'
import { getCurrentUser } from '@/lib/auth/getCurrentUser'
import { sanitizeLexicalToHtml } from '@/lib/annonces/lexical-sanitize'
import { MissionDetailCta } from '@/components/communaute/benevolat/mission-detail-cta'
import { I } from '@/components/design-system/primitives'

export const dynamic = 'force-dynamic'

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

const PAROISSE_COLORS: Record<string, string> = {
  bethleem: 'var(--p-bethleem)',
  'notre-dame-des-enfants': 'var(--p-nde)',
  caissargues: 'var(--p-caissargues)',
  'saint-pierre': 'var(--p-stpierre)',
  'saint-cesaire': 'var(--p-stcesaire)',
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

  const paroisse = resolveParoisse(mission.paroisse)
  const paroisseColor = paroisse?.slug
    ? (PAROISSE_COLORS[paroisse.slug] ?? 'var(--c-text-muted)')
    : 'var(--c-text-muted)'
  const paroisseLabel = paroisse ? (paroisse.nomCourt ?? paroisse.nom) : null
  const catLabel = CATEGORIE_LABELS[mission.categoriemission] ?? mission.categoriemission

  const descriptionHtml = mission.description ? sanitizeLexicalToHtml(mission.description) : ''

  const competences = Array.isArray(mission.competences)
    ? mission.competences
        .map((c) => (c as { competence?: string }).competence)
        .filter((c): c is string => typeof c === 'string')
    : []

  const placesRestantes =
    mission.nbVolontairesMin !== null && mission.nbVolontairesMin !== undefined
      ? Math.max(0, mission.nbVolontairesMin - nbEngages)
      : null

  const isConnected = !!user
  const isVerified =
    isConnected &&
    ['utilisateur-verifie', 'contributeur', 'moderateur', 'pretre', 'super-admin'].includes(
      typeof user.role === 'string' ? user.role : '',
    )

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
        <Link
          href="/communaute/benevolat"
          style={{
            width: 36,
            height: 36,
            borderRadius: 18,
            border: 'none',
            background: 'transparent',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            cursor: 'pointer',
            color: 'var(--c-text)',
            textDecoration: 'none',
            flexShrink: 0,
          }}
          aria-label="Retour aux missions"
        >
          <I.chevronLeft size={22} />
        </Link>
        <div style={{ flex: 1 }} />
        <button
          style={{
            background: 'transparent',
            border: 'none',
            cursor: 'pointer',
            color: 'var(--c-text)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: 8,
          }}
          aria-label="Partager"
        >
          <I.share size={20} />
        </button>
      </div>

      <div style={{ paddingBottom: 90 }}>
        {/* Hero — couleur paroisse */}
        <div style={{ padding: '0 16px' }}>
          <div
            style={{
              height: 160,
              borderRadius: 14,
              background: `color-mix(in srgb, ${paroisseColor} 18%, var(--c-neutral-100))`,
              border: '1px solid var(--c-border)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
            aria-hidden="true"
          >
            <I.handHeart size={48} color={paroisseColor} />
          </div>
        </div>

        {/* Header */}
        <div style={{ padding: '14px 20px 0' }}>
          {/* Paroisse · Catégorie */}
          <div style={{ display: 'flex', gap: 5, alignItems: 'center' }}>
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
            <span
              style={{
                fontSize: 11.5,
                color: 'var(--c-text-muted)',
                textTransform: 'uppercase',
                letterSpacing: '0.08em',
                fontWeight: 600,
              }}
            >
              {[paroisseLabel, catLabel].filter(Boolean).join(' · ')}
            </span>
          </div>

          {/* Titre */}
          <h1
            style={{
              fontFamily: 'var(--ff-display)',
              fontSize: 26,
              fontWeight: 600,
              lineHeight: 1.1,
              letterSpacing: '-0.02em',
              color: 'var(--c-text)',
              margin: '6px 0 0',
            }}
          >
            {mission.titre}
          </h1>

          {/* Meta blocs */}
          <div style={{ display: 'flex', gap: 16, marginTop: 14, flexWrap: 'wrap' }}>
            {(mission.dateDebut ?? mission.dateFin) ? (
              <div>
                <div
                  style={{
                    fontSize: 10.5,
                    fontWeight: 600,
                    letterSpacing: '0.12em',
                    textTransform: 'uppercase',
                    color: 'var(--c-text-muted)',
                  }}
                >
                  Quand
                </div>
                <div style={{ fontSize: 14, fontWeight: 500, marginTop: 2 }}>
                  {mission.dateDebut
                    ? new Date(mission.dateDebut).toLocaleDateString('fr-FR', {
                        day: 'numeric',
                        month: 'short',
                        year: 'numeric',
                      })
                    : ''}
                  {mission.dateFin
                    ? ` → ${new Date(mission.dateFin).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short', year: 'numeric' })}`
                    : ''}
                </div>
              </div>
            ) : null}

            {mission.nbVolontairesMin ? (
              <div>
                <div
                  style={{
                    fontSize: 10.5,
                    fontWeight: 600,
                    letterSpacing: '0.12em',
                    textTransform: 'uppercase',
                    color: 'var(--c-text-muted)',
                  }}
                >
                  Durée
                </div>
                <div style={{ fontSize: 14, fontWeight: 500, marginTop: 2 }}>
                  {mission.nbVolontairesMin} bénévole{mission.nbVolontairesMin > 1 ? 's' : ''}{' '}
                  nécessaires
                </div>
              </div>
            ) : null}

            {placesRestantes !== null ? (
              <div>
                <div
                  style={{
                    fontSize: 10.5,
                    fontWeight: 600,
                    letterSpacing: '0.12em',
                    textTransform: 'uppercase',
                    color: 'var(--c-text-muted)',
                  }}
                >
                  Places restantes
                </div>
                <div style={{ fontSize: 14, fontWeight: 500, marginTop: 2 }}>
                  {placesRestantes} / {mission.nbVolontairesMin ?? '?'}
                </div>
              </div>
            ) : null}
          </div>

          {/* Description */}
          {descriptionHtml ? (
            <div
              style={{
                fontSize: 14,
                color: 'var(--c-text-secondary)',
                lineHeight: 1.6,
                marginTop: 16,
              }}
              dangerouslySetInnerHTML={{ __html: descriptionHtml }}
            />
          ) : null}

          {/* Card compétences */}
          {competences.length > 0 ? (
            <div
              style={{
                background: 'var(--c-surface)',
                border: '1px solid var(--c-border)',
                borderRadius: 'var(--r-4)',
                padding: 14,
                marginTop: 16,
              }}
            >
              <div
                style={{
                  fontSize: 10.5,
                  fontWeight: 600,
                  letterSpacing: '0.12em',
                  textTransform: 'uppercase',
                  color: 'var(--c-text-muted)',
                  marginBottom: 10,
                }}
              >
                Compétences souhaitées
              </div>
              <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                {competences.map((c) => (
                  <span
                    key={c}
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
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
            </div>
          ) : null}

          {/* Card responsable */}
          {mission.contactNom ? (
            <div
              style={{
                background: 'var(--c-surface)',
                border: '1px solid var(--c-border)',
                borderRadius: 'var(--r-4)',
                padding: 14,
                marginTop: 10,
              }}
            >
              <div
                style={{
                  fontSize: 10.5,
                  fontWeight: 600,
                  letterSpacing: '0.12em',
                  textTransform: 'uppercase',
                  color: 'var(--c-text-muted)',
                  marginBottom: 8,
                }}
              >
                Responsable
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                <div
                  style={{
                    width: 42,
                    height: 42,
                    borderRadius: '50%',
                    background: paroisseColor,
                    color: '#fff',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontSize: 15,
                    fontWeight: 600,
                    letterSpacing: 0.4,
                    flexShrink: 0,
                  }}
                  aria-hidden="true"
                >
                  {mission.contactNom
                    .split(' ')
                    .map((w) => w[0])
                    .slice(0, 2)
                    .join('')
                    .toUpperCase()}
                </div>
                <div style={{ flex: 1 }}>
                  <div style={{ fontSize: 14, fontWeight: 600 }}>{mission.contactNom}</div>
                  <div style={{ fontSize: 11.5, color: 'var(--c-text-muted)' }}>
                    {paroisseLabel ?? 'Responsable'}
                  </div>
                </div>
                <div
                  style={{
                    width: 36,
                    height: 36,
                    borderRadius: 18,
                    border: '1px solid var(--c-border)',
                    background: 'var(--c-surface)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    flexShrink: 0,
                  }}
                  aria-hidden="true"
                >
                  <I.mail size={16} color="var(--c-secondary)" />
                </div>
              </div>
            </div>
          ) : null}

          {/* CTA */}
          <div style={{ marginTop: 20 }}>
            {isVerified ? (
              <MissionDetailCta
                missionId={mission.id}
                statut={mission.statut}
                urgence={mission.urgence}
                isUserVolunteer={isUserVolunteer}
                userRole={user.role}
                categoriemission={mission.categoriemission}
                paroisseSlug={paroisse?.slug ?? ''}
                nbEngages={nbEngages}
                nbVolontairesMax={mission.nbVolontairesMax ?? null}
              />
            ) : !isConnected ? (
              <Link
                href="/connexion"
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 8,
                  width: '100%',
                  padding: '12px 20px',
                  borderRadius: 9999,
                  background: 'var(--c-secondary)',
                  color: 'var(--c-neutral-50)',
                  fontSize: 14,
                  fontWeight: 600,
                  textDecoration: 'none',
                  lineHeight: 1,
                }}
              >
                <I.handHeart size={16} />
                Se connecter pour aider
              </Link>
            ) : (
              <Link
                href="/parametres/verification"
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 8,
                  width: '100%',
                  padding: '12px 20px',
                  borderRadius: 9999,
                  border: '1px solid var(--c-border-strong)',
                  background: 'var(--c-surface)',
                  color: 'var(--c-secondary)',
                  fontSize: 14,
                  fontWeight: 600,
                  textDecoration: 'none',
                  lineHeight: 1,
                }}
              >
                Demander la vérification
              </Link>
            )}
          </div>
        </div>
      </div>
    </>
  )
}
