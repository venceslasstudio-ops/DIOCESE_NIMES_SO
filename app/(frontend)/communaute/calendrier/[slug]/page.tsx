import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import Link from 'next/link'
import Image from 'next/image'
import { format } from 'date-fns'
import { fr } from 'date-fns/locale'

import { getEvenementBySlug } from '@/lib/evenements/get-evenement'
import { getPayload } from '@/lib/payload/getPayloadHMR'
import { getCurrentUser } from '@/lib/auth/getCurrentUser'
import { getPlacesRestantes } from '@/lib/inscriptions/check-places'
import { getEnv } from '@/lib/env'
import { LexicalContent } from '@/components/annonces/lexical-content'
import { EventInscriptionPanel } from '@/components/communaute/calendrier/event-inscription-panel'
import { CopyLinkItem } from '@/components/communaute/calendrier/copy-link-item'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import type { Evenement, Paroisse, Inscription } from '@/payload-types'
import { buildPageMetadata } from '@/lib/seo/build-page-metadata'
import { buildEvent } from '@/lib/seo/schema/build-event'
import { buildBreadcrumb } from '@/lib/seo/schema/build-breadcrumb'
import { JsonLd } from '@/components/seo/json-ld'

export const dynamic = 'force-dynamic'

export const revalidate = 300 // 5 minutes cache
export const dynamicParams = true

interface Props {
  params: Promise<{ slug: string }>
}

const APP_URL = getEnv().NEXT_PUBLIC_SITE_URL

// Paroisse slug → CSS variable
const PAROISSE_COLOR: Record<string, string> = {
  bethleem: 'var(--p-bethleem)',
  'notre-dame-des-enfants': 'var(--p-nde)',
  caissargues: 'var(--p-caissargues)',
  'saint-pierre': 'var(--p-stpierre)',
  'saint-cesaire': 'var(--p-stcesaire)',
}

function getParoisseColor(slug: string): string {
  return PAROISSE_COLOR[slug] ?? 'var(--c-secondary)'
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params
  const evenement = await getEvenementBySlug(slug)
  if (!evenement) return {}

  const descriptionText = evenement.lieu
    ? `Événement le ${format(new Date(evenement.dateDebut), 'dd MMMM yyyy', { locale: fr })} à ${evenement.lieu}.`
    : ''

  const imageUrl =
    evenement.image && typeof evenement.image === 'object' && 'url' in evenement.image
      ? evenement.image.url
      : null

  return buildPageMetadata({
    title: evenement.titre,
    description: descriptionText || null,
    canonical: `/communaute/calendrier/${slug}`,
    image: imageUrl ?? null,
    // 'event' n'est pas un type OpenGraph supporté par Next Metadata → crash
    // "Invalid OpenGraph type: event" (audit C1). Le détail événementiel est
    // décrit en JSON-LD (buildEvent) ; côté OG on reste sur 'article'.
    type: 'article',
    siteName: 'Paroisses Nîmes Sud-Ouest',
    locale: 'fr_FR',
  })
}

function buildGoogleCalendarLink(evenement: Evenement): string {
  const start = format(new Date(evenement.dateDebut), "yyyyMMdd'T'HHmmss")
  const end = evenement.dateFin
    ? format(new Date(evenement.dateFin), "yyyyMMdd'T'HHmmss")
    : format(new Date(new Date(evenement.dateDebut).getTime() + 3600000), "yyyyMMdd'T'HHmmss")
  const urlParams = new URLSearchParams({
    action: 'TEMPLATE',
    text: evenement.titre,
    dates: `${start}/${end}`,
    details: evenement.lieu ?? '',
    location: evenement.lieu ?? '',
  })
  return `https://calendar.google.com/calendar/render?${urlParams.toString()}`
}

function buildIcsContent(evenement: Evenement): string {
  const start = format(new Date(evenement.dateDebut), "yyyyMMdd'T'HHmmss")
  const end = evenement.dateFin
    ? format(new Date(evenement.dateFin), "yyyyMMdd'T'HHmmss")
    : format(new Date(new Date(evenement.dateDebut).getTime() + 3600000), "yyyyMMdd'T'HHmmss")
  const now = format(new Date(), "yyyyMMdd'T'HHmmss")
  const uid = `${String(evenement.id)}-${evenement.slug ?? 'event'}@nimes-sud.catholique.fr`

  return [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Paroisse Nimes Sud//FR',
    'BEGIN:VEVENT',
    `UID:${uid}`,
    `DTSTAMP:${now}`,
    `SUMMARY:${evenement.titre}`,
    `DTSTART:${start}`,
    `DTEND:${end}`,
    evenement.lieu ? `LOCATION:${evenement.lieu}` : '',
    'END:VEVENT',
    'END:VCALENDAR',
  ]
    .filter(Boolean)
    .join('\n')
}

export default async function EvenementDetailPage({ params }: Props) {
  const { slug } = await params
  const evenement = await getEvenementBySlug(slug)
  if (!evenement) notFound()

  const user = await getCurrentUser()
  const payload = await getPayload()

  let userInscription: Inscription | null = null
  let isVerified = false
  let isAuthenticated = false

  if (user) {
    isAuthenticated = true
    const role = typeof user.role === 'string' ? user.role : ''
    const authorizedRoles = [
      'utilisateur-verifie',
      'contributeur',
      'moderateur',
      'pretre',
      'super-admin',
    ]
    isVerified = authorizedRoles.includes(role)

    const { docs } = await payload.find({
      collection: 'inscriptions',
      where: {
        and: [
          { evenement: { equals: evenement.id } },
          { utilisateur: { equals: user.id } },
          { statut: { equals: 'active' } },
        ],
      },
      limit: 1,
    })
    if (docs.length > 0 && docs[0]) {
      userInscription = docs[0]
    }
  }

  const placesRestantes = evenement.places
    ? await getPlacesRestantes(evenement.id, evenement.places)
    : null

  const isPast = evenement.dateDebut && new Date(evenement.dateDebut) < new Date()
  const isAnnule = evenement.statut === 'annule'
  const canRegister = evenement.inscriptionActive && !isPast && !isAnnule

  const paroisses = (evenement.paroisses as Paroisse[] | undefined) ?? []
  const canonicalUrl = `${APP_URL}/communaute/calendrier/${slug}`

  const firstParoisse = paroisses[0]
  // slug is non-nullable on Paroisse
  const paroisseColor = firstParoisse ? getParoisseColor(firstParoisse.slug) : 'var(--c-secondary)'

  const imageUrl =
    evenement.image && typeof evenement.image === 'object' && 'url' in evenement.image
      ? evenement.image.url
      : null

  const imageAlt =
    evenement.image && typeof evenement.image === 'object' && 'alt' in evenement.image
      ? ((evenement.image.alt as string | null | undefined) ?? evenement.titre)
      : evenement.titre

  const eventLd = buildEvent({
    name: evenement.titre,
    startDate: evenement.dateDebut,
    endDate: evenement.dateFin ?? null,
    location: evenement.lieu
      ? {
          name: evenement.lieu,
          geo: evenement.lieuGps?.lat
            ? { latitude: evenement.lieuGps.lat, longitude: evenement.lieuGps.lng ?? 0 }
            : null,
        }
      : null,
    image: imageUrl ?? null,
    description: evenement.lieu ?? null,
    organizer: firstParoisse
      ? { name: firstParoisse.nom, url: `${APP_URL}/paroisses/${firstParoisse.slug}` }
      : null,
    eventStatus: evenement.statut === 'annule' ? 'EventCancelled' : 'EventScheduled',
    isAccessibleForFree: true,
    offersUrl: canonicalUrl,
  })

  const breadcrumbLd = buildBreadcrumb([
    { name: 'Accueil', item: APP_URL },
    { name: 'Communauté', item: `${APP_URL}/communaute` },
    { name: 'Calendrier', item: `${APP_URL}/communaute/calendrier` },
    { name: evenement.titre, item: canonicalUrl },
  ])

  return (
    <>
      <JsonLd data={eventLd} />
      <JsonLd data={breadcrumbLd} />

      {/* AppBar avec back + share */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: 12,
          padding: '12px 12px 8px',
          minHeight: 52,
        }}
      >
        <Link
          href="/communaute/calendrier"
          aria-label="Retour au calendrier"
          style={{
            width: 36,
            height: 36,
            borderRadius: 18,
            border: 'none',
            background: 'transparent',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            color: 'var(--c-text)',
            textDecoration: 'none',
            flexShrink: 0,
          }}
        >
          <svg
            width={22}
            height={22}
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth={1.6}
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="m15 6-6 6 6 6" />
          </svg>
        </Link>
        <div style={{ flex: 1 }} />
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button
              aria-label="Partager"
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
              }}
            >
              <svg
                width={20}
                height={20}
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth={1.6}
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <circle cx="6" cy="12" r="3" />
                <circle cx="18" cy="6" r="3" />
                <circle cx="18" cy="18" r="3" />
                <path d="m9 11 6-3.5M9 13l6 3.5" />
              </svg>
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <CopyLinkItem url={canonicalUrl} />
            <DropdownMenuItem asChild>
              <a
                href={buildGoogleCalendarLink(evenement)}
                target="_blank"
                rel="noopener noreferrer"
                className="cursor-pointer"
              >
                Ajouter à Google Calendar
              </a>
            </DropdownMenuItem>
            <DropdownMenuItem asChild>
              <a
                href={`data:text/calendar;charset=utf8,${encodeURIComponent(buildIcsContent(evenement))}`}
                download={`${String(evenement.slug)}.ics`}
                className="cursor-pointer"
              >
                Télécharger .ics
              </a>
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>

      <div style={{ paddingBottom: 90 }}>
        {/* Image hero */}
        <div style={{ padding: '0 16px' }}>
          {imageUrl ? (
            <div
              style={{
                height: 160,
                borderRadius: 'var(--r-4)',
                overflow: 'hidden',
                position: 'relative',
              }}
            >
              <Image
                src={imageUrl}
                alt={imageAlt}
                fill
                style={{ objectFit: 'cover' }}
                sizes="(max-width: 768px) calc(100vw - 32px), 700px"
                priority
              />
            </div>
          ) : (
            <div
              style={{
                height: 160,
                borderRadius: 'var(--r-4)',
                background: `repeating-linear-gradient(135deg, var(--c-neutral-100), var(--c-neutral-100) 8px, transparent 8px, transparent 16px), var(--c-neutral-100)`,
                border: '1px solid var(--c-border)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <span
                style={{
                  fontFamily: 'var(--ff-mono)',
                  fontSize: 10.5,
                  color: 'var(--c-text-muted)',
                  textTransform: 'uppercase',
                  letterSpacing: '0.08em',
                  background: 'rgba(255,255,255,0.85)',
                  padding: '3px 8px',
                  borderRadius: 4,
                }}
              >
                {evenement.categorie}
              </span>
            </div>
          )}
        </div>

        {/* Titre + métadonnées */}
        <div style={{ padding: '14px 20px 0' }}>
          <div style={{ display: 'flex', gap: 5, alignItems: 'center' }}>
            <span
              style={{
                width: 6,
                height: 6,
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
              {paroisses.map((p) => p.nom).join(', ')}
              {` · ${evenement.categorie}`}
            </span>
          </div>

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
            {evenement.titre}
          </h1>

          {isAnnule ? (
            <div style={{ marginTop: 8 }}>
              <span
                style={{
                  fontSize: 11,
                  fontWeight: 500,
                  padding: '2px 8px',
                  borderRadius: 'var(--r-pill)',
                  background: 'var(--c-rouge-soft)',
                  color: 'var(--c-rouge)',
                }}
              >
                Annulé
              </span>
            </div>
          ) : null}

          {/* Quand / Où */}
          <div style={{ display: 'flex', gap: 16, marginTop: 14, flexWrap: 'wrap' }}>
            <div>
              <div
                style={{
                  fontSize: 10,
                  fontWeight: 600,
                  textTransform: 'uppercase',
                  letterSpacing: '0.08em',
                  color: 'var(--c-text-muted)',
                }}
              >
                Quand
              </div>
              <div style={{ fontSize: 14, fontWeight: 500, marginTop: 2, color: 'var(--c-text)' }}>
                {format(new Date(evenement.dateDebut), "EEE. d MMM · HH'h'mm", { locale: fr })}
                {evenement.dateFin ? `–${format(new Date(evenement.dateFin), "HH'h'mm")}` : null}
              </div>
            </div>
            {evenement.lieu ? (
              <div>
                <div
                  style={{
                    fontSize: 10,
                    fontWeight: 600,
                    textTransform: 'uppercase',
                    letterSpacing: '0.08em',
                    color: 'var(--c-text-muted)',
                  }}
                >
                  Où
                </div>
                <div
                  style={{ fontSize: 14, fontWeight: 500, marginTop: 2, color: 'var(--c-text)' }}
                >
                  {evenement.lieu}
                </div>
              </div>
            ) : null}
          </div>

          {/* Description */}
          {evenement.description ? (
            <div style={{ marginTop: 16 }}>
              <LexicalContent data={evenement.description} />
            </div>
          ) : null}

          {/* Card inscription */}
          {canRegister ? (
            <EventInscriptionPanel
              evenementId={evenement.id}
              inscriptionActive={evenement.inscriptionActive ?? false}
              places={evenement.places ?? null}
              placesRestantes={placesRestantes}
              userInscription={
                userInscription
                  ? {
                      id: userInscription.id,
                      adultes: userInscription.adultes,
                      enfants: userInscription.enfants ?? 0,
                    }
                  : null
              }
              isAuthenticated={isAuthenticated}
              isVerified={isVerified}
            />
          ) : null}

          {/* Bouton Ajouter à mon calendrier */}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <button
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 8,
                  width: '100%',
                  marginTop: 10,
                  padding: '12px 16px',
                  borderRadius: 'var(--r-3)',
                  border: '1px solid var(--c-border)',
                  background: 'var(--c-surface)',
                  color: 'var(--c-text)',
                  fontSize: 14,
                  fontWeight: 500,
                  cursor: 'pointer',
                }}
              >
                <svg
                  width={16}
                  height={16}
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth={1.6}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <rect x="3" y="5" width="18" height="16" rx="2" />
                  <path d="M3 9h18M8 3v4M16 3v4" />
                </svg>
                Ajouter à mon calendrier
              </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="center">
              <DropdownMenuItem asChild>
                <a
                  href={buildGoogleCalendarLink(evenement)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="cursor-pointer"
                >
                  Google Calendar
                </a>
              </DropdownMenuItem>
              <DropdownMenuItem asChild>
                <a
                  href={`data:text/calendar;charset=utf8,${encodeURIComponent(buildIcsContent(evenement))}`}
                  download={`${String(evenement.slug)}.ics`}
                  className="cursor-pointer"
                >
                  Apple / Outlook (.ics)
                </a>
              </DropdownMenuItem>
              <CopyLinkItem url={canonicalUrl} />
            </DropdownMenuContent>
          </DropdownMenu>

          {/* Card map */}
          {evenement.lieu ? (
            <div
              style={{
                marginTop: 18,
                borderRadius: 'var(--r-3)',
                border: '1px solid var(--c-border)',
                background: 'var(--c-surface)',
                overflow: 'hidden',
              }}
            >
              {evenement.lieuGps?.lat ? (
                <a
                  href={`https://maps.google.com/?q=${String(evenement.lieuGps.lat)},${String(evenement.lieuGps.lng)}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={`Ouvrir ${evenement.lieu} dans Google Maps`}
                  style={{ display: 'block' }}
                >
                  <div
                    style={{
                      height: 120,
                      background: 'var(--c-bleu-soft)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                  >
                    <svg
                      width={32}
                      height={32}
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="var(--c-bleu)"
                      strokeWidth={1.4}
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    >
                      <path d="M12 21s7-7 7-12a7 7 0 0 0-14 0c0 5 7 12 7 12z" />
                      <circle cx="12" cy="9" r="2.5" />
                    </svg>
                  </div>
                </a>
              ) : (
                <div
                  style={{
                    height: 120,
                    background: 'var(--c-neutral-100)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <svg
                    width={32}
                    height={32}
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="var(--c-text-faint)"
                    strokeWidth={1.4}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <path d="M12 21s7-7 7-12a7 7 0 0 0-14 0c0 5 7 12 7 12z" />
                    <circle cx="12" cy="9" r="2.5" />
                  </svg>
                </div>
              )}
              <div style={{ padding: 12 }}>
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 6,
                    fontSize: 12.5,
                    fontWeight: 600,
                    color: 'var(--c-text)',
                  }}
                >
                  <svg
                    width={14}
                    height={14}
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth={1.6}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <path d="M12 21s7-7 7-12a7 7 0 0 0-14 0c0 5 7 12 7 12z" />
                    <circle cx="12" cy="9" r="2.5" />
                  </svg>
                  {evenement.lieu}
                </div>
                {evenement.lieuGps?.lat ? (
                  <div
                    style={{
                      color: 'var(--c-text-muted)',
                      marginTop: 2,
                      marginLeft: 20,
                      fontSize: 12.5,
                    }}
                  >
                    {String(evenement.lieuGps.lat)}, {String(evenement.lieuGps.lng)}
                  </div>
                ) : null}
              </div>
            </div>
          ) : null}
        </div>
      </div>
    </>
  )
}
