import Image from 'next/image'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import type { Metadata } from 'next'
import { headers } from 'next/headers'

import { getParoisseBySlug } from '../../../../lib/payload/getParoisses'
import { ILLUSTRATIONS, type IllustrationKey } from '@/lib/images/catalog'
import { getNextMass } from '../../../../lib/horaires/get-next-mass'
import { libelleJourRelatif } from '../../../../lib/horaires/relative-day'
import {
  getFeuilleMetadata,
  type FeuilleMetadata,
} from '../../../../lib/feuille-paroissiale/get-metadata'
import { buildPageMetadata } from '../../../../lib/seo/build-page-metadata'
import { buildChurch, buildBreadcrumb } from '../../../../lib/seo/schema'
import { getEnv } from '../../../../lib/env'
import { logger } from '../../../../lib/logger'
import { HorairesSchema } from '../../../../lib/validation/horaires'

import { paroisseColor, paroisseSoftColor } from '../../../../lib/paroisses/colors'

export const dynamic = 'force-dynamic'

export const revalidate = 1800

const PAROISSE_SLUGS = [
  'bethleem',
  'notre-dame-des-enfants',
  'caissargues',
  'saint-pierre',
  'saint-cesaire',
]

export function generateStaticParams() {
  return PAROISSE_SLUGS.map((slug) => ({ slug }))
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>
}): Promise<Metadata> {
  const { slug } = await params
  try {
    const paroisse = await getParoisseBySlug(slug)
    const siteUrl = getEnv().NEXT_PUBLIC_SITE_URL
    const canonical = `${siteUrl.replace(/\/$/, '')}/paroisses/${slug}`
    const title = `Paroisse ${paroisse.nom} — Nîmes Sud-Ouest — Messes, événements, contact`
    const description = `Vie de la paroisse ${paroisse.nom} à Nîmes : prochaines messes, événements, prêtre référent, démarches sacramentelles. Adresse : ${paroisse.adresse ?? ''}.`
    return buildPageMetadata({
      title,
      description: description.slice(0, 160),
      canonical,
      image: paroisse.photoCouvUrl,
      imageAlt: `Photo de la paroisse ${paroisse.nom}`,
      type: 'website',
    })
  } catch {
    return buildPageMetadata({
      title: 'Paroisse — Nîmes Sud-Ouest',
      canonical: `${getEnv().NEXT_PUBLIC_SITE_URL.replace(/\/$/, '')}/paroisses/${slug}`,
    })
  }
}

interface Props {
  params: Promise<{ slug: string }>
}

const DAY_MAP: Record<string, string> = {
  lundi: 'Monday',
  mardi: 'Tuesday',
  mercredi: 'Wednesday',
  jeudi: 'Thursday',
  vendredi: 'Friday',
  samedi: 'Saturday',
  dimanche: 'Sunday',
}

const DAY_FR: Record<string, string> = {
  lundi: 'Lundi',
  mardi: 'Mardi',
  mercredi: 'Mercredi',
  jeudi: 'Jeudi',
  vendredi: 'Vendredi',
  samedi: 'Samedi',
  dimanche: 'Dimanche',
}

function buildOpeningHours(
  horaires: unknown,
): { dayOfWeek: string; opens: string; closes: string }[] {
  const parsed = HorairesSchema.safeParse(horaires)
  if (!parsed.success) return []

  const h = parsed.data
  const out: { dayOfWeek: string; opens: string; closes: string }[] = []

  if (h.samedi) {
    out.push({ dayOfWeek: 'Saturday', opens: h.samedi, closes: addDuration(h.samedi, 90) })
  }
  if (h.dimanche) {
    out.push({ dayOfWeek: 'Sunday', opens: h.dimanche, closes: addDuration(h.dimanche, 90) })
  }
  for (const entry of h.semaine) {
    out.push({
      dayOfWeek: DAY_MAP[entry.jour] ?? entry.jour,
      opens: entry.heure,
      closes: addDuration(entry.heure, 60),
    })
  }
  return out
}

function addDuration(time: string, minutes: number): string {
  const parts = time.split(':')
  const h = Number(parts[0])
  const m = Number(parts[1])
  const total = h * 60 + m + minutes
  const nh = Math.floor(total / 60) % 24
  const nm = total % 60
  return `${String(nh).padStart(2, '0')}:${String(nm).padStart(2, '0')}`
}

/** Format "HH:MM" → "HH h MM" (canvas style), supprime "00" minutes */
function formatHeure(hhmm: string): string {
  const [hh, mm] = hhmm.split(':')
  if (mm === '00') return `${String(Number(hh))} h`
  return `${String(Number(hh))} h ${mm}`
}

/** Format next mass date: "Dim. 17 mai · 10 h 30" */
function formatNextMassDate(isoString: string): string {
  const dt = new Date(isoString)
  const dayShort = dt.toLocaleDateString('fr-FR', { weekday: 'short' })
  const day = dt.getDate()
  const month = dt.toLocaleDateString('fr-FR', { month: 'long' })
  const hh = dt.getHours()
  const mm = dt.getMinutes()
  const heureStr = mm === 0 ? `${hh} h` : `${hh} h ${String(mm).padStart(2, '0')}`
  const dayCapital = dayShort.charAt(0).toUpperCase() + dayShort.slice(1)
  return `${dayCapital} ${day} ${month} · ${heureStr}`
}

/** Get current week number (ISO) */
function getWeekNumber(date: Date): number {
  const d = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()))
  const dayNum = d.getUTCDay() || 7
  d.setUTCDate(d.getUTCDate() + 4 - dayNum)
  const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1))
  return Math.ceil(((d.getTime() - yearStart.getTime()) / 86_400_000 + 1) / 7)
}

export default async function ParoisseSlugPage({ params }: Props) {
  const { slug } = await params
  const nonce = (await headers()).get('x-middleware-request-x-nonce') ?? undefined

  let paroisse
  try {
    paroisse = await getParoisseBySlug(slug)
  } catch {
    notFound()
  }

  const startMs = Date.now()
  const siteUrl = getEnv().NEXT_PUBLIC_SITE_URL.replace(/\/$/, '')

  const [nextMass, feuilleMeta] = await Promise.all([
    getNextMass({ paroisseSlug: slug }).catch(() => null),
    getFeuilleMetadata(slug).catch((): FeuilleMetadata => ({ weekIso: '', exists: false })),
  ])

  logger.debug({ slug, durationMs: Date.now() - startMs }, 'paroisse.page_view')

  const openingHours = buildOpeningHours(
    paroisse.horairesActifs === 'ete' ? paroisse.horairesEte : paroisse.horairesHiver,
  )

  const gps = paroisse.coordonneesGps?.lat != null ? paroisse.coordonneesGps : undefined

  const churchSchema = buildChurch({
    name: `Paroisse ${paroisse.nom}`,
    url: `${siteUrl}/paroisses/${slug}`,
    image: paroisse.photoCouvUrl,
    telephone: paroisse.telephone,
    email: paroisse.email,
    address: paroisse.adresse
      ? { streetAddress: paroisse.adresse, addressLocality: 'Nîmes' }
      : undefined,
    geo: gps
      ? {
          latitude: gps.lat ?? 0,
          longitude: gps.lng ?? 0,
        }
      : undefined,
    openingHours: openingHours.length ? openingHours : undefined,
    religion: 'Catholic',
    parentOrganization: {
      name: 'Diocèse de Nîmes',
      url: 'https://nimes-catholique.fr',
    },
    areaServed: { name: 'Nîmes' },
  })

  const breadcrumbSchema = buildBreadcrumb([
    { name: 'Accueil', item: siteUrl },
    { name: 'Paroisses', item: `${siteUrl}/paroisses` },
    { name: paroisse.nom, item: `${siteUrl}/paroisses/${slug}` },
  ])

  const jsonLd = [churchSchema, breadcrumbSchema]

  // Build horaires rows from parsed data
  const rawHoraires =
    paroisse.horairesActifs === 'ete' ? paroisse.horairesEte : paroisse.horairesHiver
  const parsedHoraires = rawHoraires ? HorairesSchema.safeParse(rawHoraires) : null
  const horaires = parsedHoraires?.success ? parsedHoraires.data : null

  const horairesRows: [string, string][] = []
  if (horaires) {
    if (horaires.dimanche) {
      horairesRows.push(['Dimanche', formatHeure(horaires.dimanche)])
    }
    if (horaires.samedi) {
      horairesRows.push(['Samedi', formatHeure(horaires.samedi)])
    }
    for (const entry of horaires.semaine) {
      horairesRows.push([DAY_FR[entry.jour] ?? entry.jour, formatHeure(entry.heure)])
    }
  }

  // Couleur canonique AAA (DESIGN.md A2) — la valeur DB est un legacy sage
  const couleur = paroisseColor(slug) ?? 'var(--p-bethleem)'
  const couleurSoft = paroisseSoftColor(slug) ?? '#eef4ff'
  const FALLBACK_ILLUSTRATION: Record<string, IllustrationKey> = {
    bethleem: 'nefRomane',
    'notre-dame-des-enfants': 'vitrail',
    caissargues: 'lavandeValensole',
    'saint-pierre': 'maisonCarree',
    'saint-cesaire': 'oliviersVanGogh',
  }
  const heroFallback = ILLUSTRATIONS[FALLBACK_ILLUSTRATION[slug] ?? 'nefRomane']
  const heroPhoto =
    paroisse.photoCouvUrl && paroisse.photoCouvUrl.length > 0
      ? paroisse.photoCouvUrl
      : heroFallback.src

  // Next mass display
  const now = new Date()
  const weekNum = getWeekNumber(now)

  let nextMassDateStr = ''
  let nextMassMeta = ''
  if (nextMass) {
    nextMassDateStr = formatNextMassDate(nextMass.dateTime)
    const dt = new Date(nextMass.dateTime)
    // Libellé calendaire Europe/Paris partagé avec l'accueil (lib/horaires/relative-day)
    const joursStr = libelleJourRelatif(now, dt)
    nextMassMeta = nextMass.fete ? `${joursStr} · ${nextMass.fete}` : joursStr
  }

  return (
    <main id="main-content">
      <script
        nonce={nonce}
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(jsonLd).replace(/</g, '\\u003c'),
        }}
      />

      {/* Back button — overlay */}
      <div
        style={{
          position: 'fixed',
          top: 'calc(env(safe-area-inset-top, 0px) + 12px)',
          left: 12,
          zIndex: 20,
        }}
      >
        <Link
          href="/"
          aria-label="Retour à l'accueil"
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            width: 36,
            height: 36,
            borderRadius: 18,
            background: 'rgba(255,255,255,0.85)',
            backdropFilter: 'blur(20px)',
            WebkitBackdropFilter: 'blur(20px)',
            border: 'none',
            textDecoration: 'none',
            color: 'var(--c-text)',
          }}
        >
          {/* ChevLeft inline SVG */}
          <svg
            width={20}
            height={20}
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth={1.6}
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <path d="m15 6-6 6 6 6" />
          </svg>
        </Link>
      </div>

      <div className="paroisse-hub" style={{ paddingBottom: 90 }}>
        {/* Hero — photo de l'église + scrim bas pour le texte */}
        <div
          style={{
            height: 220,
            position: 'relative',
            overflow: 'hidden',
            background: `linear-gradient(135deg, ${couleurSoft} 0%, #ffffff 100%)`,
            display: 'flex',
            alignItems: 'flex-end',
            padding: 20,
          }}
        >
          <Image
            src={heroPhoto}
            alt=""
            fill
            priority
            sizes="100vw"
            style={{ objectFit: 'cover' }}
          />
          <div
            aria-hidden="true"
            style={{
              position: 'absolute',
              inset: 0,
              background: 'linear-gradient(180deg, rgba(11,18,32,0) 35%, rgba(11,18,32,0.55) 100%)',
            }}
          />
          <div style={{ color: '#ffffff', position: 'relative' }}>
            <span
              className="pill"
              style={{
                background: 'rgba(255,255,255,0.8)',
                color: couleur,
                borderColor: 'rgba(226,232,240,0.6)',
                fontWeight: 600,
              }}
            >
              <span className="dot" style={{ background: couleur }} />
              {paroisse.nom}
            </span>
            <h1
              style={{
                fontFamily: 'var(--ff-display)',
                fontSize: 28,
                fontWeight: 650,
                lineHeight: 1.1,
                letterSpacing: '-0.02em',
                color: '#ffffff',
                margin: '10px 0 0',
              }}
            >
              Paroisse {paroisse.nom}
            </h1>
            {paroisse.adresse ? (
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 4,
                  fontSize: 12.5,
                  marginTop: 4,
                  opacity: 0.9,
                }}
              >
                {/* MapPin inline */}
                <svg
                  width={12}
                  height={12}
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth={1.6}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                  style={{ flexShrink: 0, verticalAlign: -2 }}
                >
                  <path d="M12 21s7-7 7-12a7 7 0 0 0-14 0c0 5 7 12 7 12z" />
                  <circle cx="12" cy="9" r="2.5" />
                </svg>
                {paroisse.adresse}
              </div>
            ) : null}
          </div>
        </div>

        <div className="paroisse-grid">
          <div className="paroisse-area-main">
            {/* Next mass card */}
            {nextMass ? (
              <div style={{ padding: '20px 16px 0' }}>
                <div
                  className="card"
                  style={{
                    padding: 14,
                    background:
                      'linear-gradient(160deg, var(--c-sage-soft) 0%, var(--c-surface) 80%)',
                    borderColor: 'var(--c-border)',
                  }}
                >
                  <div className="micro">Prochaine messe</div>
                  <h2
                    style={{
                      fontFamily: 'var(--ff-display)',
                      fontSize: 22,
                      fontWeight: 600,
                      lineHeight: 1.1,
                      letterSpacing: '-0.02em',
                      color: 'var(--c-text)',
                      margin: '4px 0 0',
                    }}
                  >
                    {nextMassDateStr}
                  </h2>
                  {nextMassMeta ? (
                    <div style={{ marginTop: 8, fontSize: 12.5, color: 'var(--c-text-muted)' }}>
                      {nextMassMeta}
                    </div>
                  ) : null}
                </div>
              </div>
            ) : null}

            {/* Horaires des messes */}
            {horairesRows.length > 0 ? (
              <>
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'baseline',
                    justifyContent: 'space-between',
                    padding: '20px 16px 8px',
                  }}
                >
                  <div className="micro" style={{ color: 'var(--c-text-muted)' }}>
                    Horaires des messes
                  </div>
                </div>
                <div style={{ padding: '0 16px' }}>
                  <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
                    {horairesRows.map(([jour, heure], i) => (
                      <div
                        key={jour}
                        style={{
                          display: 'flex',
                          justifyContent: 'space-between',
                          padding: '12px 14px',
                          borderBottom:
                            i < horairesRows.length - 1 ? '0.5px solid var(--c-divider)' : 'none',
                          fontSize: 13.5,
                        }}
                      >
                        <span>{jour}</span>
                        <span style={{ fontWeight: 600, fontVariantNumeric: 'tabular-nums' }}>
                          {heure.replace(/\s*h\s*/g, 'h')}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </>
            ) : null}
          </div>

          <div className="paroisse-area-aside">
            {/* Contact */}
            {(paroisse.telephone ?? paroisse.email) ? (
              <>
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'baseline',
                    justifyContent: 'space-between',
                    padding: '20px 16px 8px',
                  }}
                >
                  <div className="micro" style={{ color: 'var(--c-text-muted)' }}>
                    Contact
                  </div>
                </div>
                <div style={{ padding: '0 16px 24px' }}>
                  <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
                    {paroisse.telephone ? (
                      <a
                        href={`tel:${paroisse.telephone}`}
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: 10,
                          padding: '14px',
                          borderBottom: paroisse.email ? '0.5px solid var(--c-divider)' : 'none',
                          textDecoration: 'none',
                          color: 'inherit',
                        }}
                      >
                        {/* phone icon */}
                        <svg
                          width={18}
                          height={18}
                          viewBox="0 0 24 24"
                          fill="none"
                          stroke="var(--c-secondary)"
                          strokeWidth={1.6}
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          aria-hidden="true"
                          style={{ flexShrink: 0 }}
                        >
                          <path d="M21 17v3a2 2 0 0 1-2.2 2 19 19 0 0 1-8.3-3 19 19 0 0 1-6-6A19 19 0 0 1 1.5 4.8 2 2 0 0 1 3.5 2.5h3a2 2 0 0 1 2 1.7 13 13 0 0 0 .7 2.8 2 2 0 0 1-.5 2.1L7.4 10.4a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.5c.9.3 1.8.6 2.8.7A2 2 0 0 1 21 17z" />
                        </svg>
                        <div style={{ flex: 1 }}>
                          <div style={{ fontSize: 11, color: 'var(--c-text-muted)' }}>
                            Téléphone
                          </div>
                          <div
                            style={{ fontFamily: 'var(--ff-mono)', fontSize: 14, fontWeight: 500 }}
                          >
                            {paroisse.telephone}
                          </div>
                        </div>
                      </a>
                    ) : null}
                    {paroisse.email ? (
                      <a
                        href={`mailto:${paroisse.email}`}
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: 10,
                          padding: '14px',
                          textDecoration: 'none',
                          color: 'inherit',
                        }}
                      >
                        {/* mail icon */}
                        <svg
                          width={18}
                          height={18}
                          viewBox="0 0 24 24"
                          fill="none"
                          stroke="var(--c-secondary)"
                          strokeWidth={1.6}
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          aria-hidden="true"
                          style={{ flexShrink: 0 }}
                        >
                          <rect x="3" y="5" width="18" height="14" rx="2" />
                          <path d="m3 7 9 6 9-6" />
                        </svg>
                        <div style={{ flex: 1 }}>
                          <div style={{ fontSize: 11, color: 'var(--c-text-muted)' }}>Email</div>
                          <div style={{ fontSize: 13.5 }}>{paroisse.email}</div>
                        </div>
                      </a>
                    ) : null}
                  </div>

                  {/* Feuille paroissiale download */}
                  {feuilleMeta.exists ? (
                    <a
                      href={`/api/feuille-paroissiale/${slug}`}
                      download
                      className="btn btn-secondary btn-block"
                      style={{ marginTop: 12 }}
                      aria-label={`Télécharger la feuille paroissiale de la semaine ${weekNum}`}
                    >
                      {/* download icon */}
                      <svg
                        width={16}
                        height={16}
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth={1.6}
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        aria-hidden="true"
                      >
                        <path d="M12 4v12m0 0 4-4m-4 4-4-4M4 20h16" />
                      </svg>{' '}
                      Feuille paroissiale · semaine {weekNum}
                    </a>
                  ) : null}
                </div>
              </>
            ) : null}

            {/* Maillage — relie la fiche aux autres surfaces de CETTE paroisse
            (pré-filtrées). Le plus gros levier ergonomique : la fiche cesse
            d'être un cul-de-sac. Icône teintée à la couleur de la paroisse. */}
            <div
              style={{
                display: 'flex',
                alignItems: 'baseline',
                justifyContent: 'space-between',
                padding: '20px 16px 8px',
              }}
            >
              <div className="micro" style={{ color: 'var(--c-text-muted)' }}>
                Aller plus loin à {paroisse.nomCourt ?? paroisse.nom}
              </div>
            </div>
            <div style={{ padding: '0 16px 28px' }}>
              <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
                {[
                  {
                    href: `/equipe?paroisse=${slug}`,
                    label: 'Équipe pastorale',
                    desc: 'Prêtres, diacres et bénévoles',
                    icon: (
                      <>
                        <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
                        <circle cx="9" cy="7" r="4" />
                        <path d="M22 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75" />
                      </>
                    ),
                  },
                  {
                    href: `/vie-paroisse?paroisse=${slug}`,
                    label: 'Vie de la paroisse',
                    desc: 'Baptêmes, mariages, hommages',
                    icon: (
                      <path d="M12 20s-7-4.5-7-10a4 4 0 0 1 7-2.5A4 4 0 0 1 19 10c0 5.5-7 10-7 10z" />
                    ),
                  },
                  {
                    href: `/communaute/calendrier?paroisse=${slug}`,
                    label: 'Agenda & événements',
                    desc: 'Messes, temps forts, rencontres',
                    icon: (
                      <>
                        <rect x="3" y="4" width="18" height="18" rx="2" />
                        <path d="M16 2v4M8 2v4M3 10h18" />
                      </>
                    ),
                  },
                ].map((row, i, arr) => (
                  <Link
                    key={row.href}
                    href={row.href}
                    className="tap"
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: 12,
                      padding: '12px 14px',
                      borderBottom: i < arr.length - 1 ? '0.5px solid var(--c-divider)' : 'none',
                      textDecoration: 'none',
                      color: 'inherit',
                    }}
                  >
                    <span
                      aria-hidden="true"
                      style={{
                        width: 34,
                        height: 34,
                        borderRadius: 9,
                        background: couleurSoft,
                        color: couleur,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        flexShrink: 0,
                      }}
                    >
                      <svg
                        width={17}
                        height={17}
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth={1.7}
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      >
                        {row.icon}
                      </svg>
                    </span>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ fontSize: 14, fontWeight: 500 }}>{row.label}</div>
                      <div style={{ fontSize: 11.5, color: 'var(--c-text-muted)' }}>{row.desc}</div>
                    </div>
                    <svg
                      width={16}
                      height={16}
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="var(--c-text-faint)"
                      strokeWidth={1.6}
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      aria-hidden="true"
                      style={{ flexShrink: 0 }}
                    >
                      <path d="m9 6 6 6-6 6" />
                    </svg>
                  </Link>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </main>
  )
}
