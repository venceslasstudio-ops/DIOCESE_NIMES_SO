import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import Link from 'next/link'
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
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { CalendarIcon, MapPinIcon, ChevronLeftIcon, CalendarPlusIcon } from 'lucide-react'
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

export const revalidate = 300 // 5 minutes cache
export const dynamicParams = true

interface Props {
  params: Promise<{ slug: string }>
}

const APP_URL = process.env.NEXT_PUBLIC_APP_URL ?? 'https://nimes-sud.catholique.fr'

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
    type: 'event',
    siteName: 'Paroisses Nîmes Sud-Ouest',
    locale: 'fr_FR',
  })
}

function buildGoogleCalendarLink(evenement: Evenement): string {
  const start = format(new Date(evenement.dateDebut), "yyyyMMdd'T'HHmmss")
  const end = evenement.dateFin
    ? format(new Date(evenement.dateFin), "yyyyMMdd'T'HHmmss")
    : format(new Date(new Date(evenement.dateDebut).getTime() + 3600000), "yyyyMMdd'T'HHmmss")
  const params = new URLSearchParams({
    action: 'TEMPLATE',
    text: evenement.titre,
    dates: `${start}/${end}`,
    details: evenement.lieu ?? '',
    location: evenement.lieu ?? '',
  })
  return `https://calendar.google.com/calendar/render?${params.toString()}`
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
    image:
      evenement.image && typeof evenement.image === 'object' && 'url' in evenement.image
        ? evenement.image.url
        : null,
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
      <div className="container mx-auto max-w-3xl px-4 py-8">
        <Link
          href="/communaute/calendrier"
          className="text-muted-foreground hover:text-primary mb-6 inline-flex items-center text-sm"
        >
          <ChevronLeftIcon className="mr-1 h-4 w-4" /> Retour au calendrier
        </Link>

        <div className="space-y-6">
          <div>
            <div className="mb-3 flex flex-wrap gap-2">
              <Badge variant="secondary" className="capitalize">
                {evenement.categorie}
              </Badge>
              {evenement.categorieSpeciale ? (
                <Badge variant="outline" className="border-primary/50 text-primary">
                  {evenement.categorieSpeciale}
                </Badge>
              ) : null}
              {paroisses.map((p) => (
                <Badge key={p.id} variant="outline">
                  {p.nom}
                </Badge>
              ))}
              {isAnnule ? <Badge variant="destructive">Annulé</Badge> : null}
              {isPast && !isAnnule ? <Badge variant="secondary">Passé</Badge> : null}
            </div>

            <h1 className="font-display mb-4 text-3xl font-semibold sm:text-4xl">
              {evenement.titre}
            </h1>

            <div className="text-muted-foreground flex flex-col gap-2">
              <div className="flex items-center gap-2">
                <CalendarIcon className="text-primary/70 h-5 w-5" />
                <span>
                  {format(new Date(evenement.dateDebut), "EEEE d MMMM yyyy 'à' HH'h'mm", {
                    locale: fr,
                  })}
                  {evenement.dateFin
                    ? ` - ${format(new Date(evenement.dateFin), "HH'h'mm")}`
                    : null}
                </span>
              </div>

              {evenement.lieu ? (
                <div className="flex items-center gap-2">
                  <MapPinIcon className="text-primary/70 h-5 w-5" />
                  {evenement.lieuGps?.lat ? (
                    <a
                      href={`https://maps.google.com/?q=${String(evenement.lieuGps.lat)},${String(evenement.lieuGps.lng)}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="hover:text-primary hover:underline"
                    >
                      {evenement.lieu}
                    </a>
                  ) : (
                    <span>{evenement.lieu}</span>
                  )}
                </div>
              ) : null}
            </div>
          </div>

          <div className="flex flex-wrap gap-3 pt-2">
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="outline">
                  <CalendarPlusIcon className="mr-2 h-4 w-4" />
                  Ajouter au calendrier
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="start">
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
                <CopyLinkItem
                  url={`${getEnv().NEXT_PUBLIC_SITE_URL}/communaute/calendrier/${String(evenement.slug)}`}
                />
              </DropdownMenuContent>
            </DropdownMenu>
          </div>

          {evenement.description ? (
            <div className="prose dark:prose-invert max-w-none border-t pt-4">
              <LexicalContent data={evenement.description} />
            </div>
          ) : null}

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
        </div>
      </div>
    </>
  )
}
