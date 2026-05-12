import { buildPlace, type PlaceInput } from './build-place'

export interface EventInput {
  name: string
  startDate: string
  endDate?: string | null
  location?: PlaceInput | null
  image?: string | null
  description?: string | null
  organizer?: { name: string; url: string } | null
  eventStatus?: 'EventScheduled' | 'EventCancelled'
  eventAttendanceMode?:
    | 'OfflineEventAttendanceMode'
    | 'OnlineEventAttendanceMode'
    | 'MixedEventAttendanceMode'
  previousStartDate?: string | null
  offersUrl?: string | null
  isAccessibleForFree?: boolean
}

export interface EventSeriesInput {
  name: string
  image?: string | null
  description?: string | null
  subEvents: EventInput[]
}

export function buildEvent(input: EventInput): Record<string, unknown> {
  const obj: Record<string, unknown> = {
    '@context': 'https://schema.org',
    '@type': 'Event',
    name: input.name,
    startDate: input.startDate,
    eventStatus: `https://schema.org/${input.eventStatus ?? 'EventScheduled'}`,
    eventAttendanceMode: `https://schema.org/${input.eventAttendanceMode ?? 'OfflineEventAttendanceMode'}`,
  }

  if (input.endDate) obj.endDate = input.endDate
  if (input.location) obj.location = buildPlace(input.location)
  if (input.image) obj.image = input.image
  if (input.description) obj.description = input.description
  if (input.organizer) {
    obj.organizer = {
      '@type': 'Organization',
      name: input.organizer.name,
      url: input.organizer.url,
    }
  }
  if (input.previousStartDate) obj.previousStartDate = input.previousStartDate
  if (input.isAccessibleForFree !== undefined) obj.isAccessibleForFree = input.isAccessibleForFree

  if (input.offersUrl) {
    obj.offers = {
      '@type': 'Offer',
      price: '0',
      priceCurrency: 'EUR',
      availability: 'https://schema.org/InStock',
      url: input.offersUrl,
    }
  }

  return obj
}

export function buildEventSeries(input: EventSeriesInput): Record<string, unknown> {
  const obj: Record<string, unknown> = {
    '@context': 'https://schema.org',
    '@type': 'EventSeries',
    name: input.name,
    subEvent: input.subEvents.map(buildEvent),
  }
  if (input.image) obj.image = input.image
  if (input.description) obj.description = input.description
  return obj
}
