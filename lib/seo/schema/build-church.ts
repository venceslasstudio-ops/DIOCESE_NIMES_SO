import { buildPlace, type PlaceInput } from './build-place'

export interface OpeningHoursInput {
  dayOfWeek: string
  opens: string
  closes: string
}

export interface ChurchInput {
  name: string
  alternateName?: string | null
  url: string
  logo?: string | null
  image?: string | null
  telephone?: string | null
  email?: string | null
  address?: PlaceInput['address']
  geo?: PlaceInput['geo']
  openingHours?: OpeningHoursInput[]
  religion?: string
  parentOrganization?: { name: string; url: string }
  areaServed?: { name: string }
}

export function buildChurch(input: ChurchInput): Record<string, unknown> {
  const obj: Record<string, unknown> = {
    '@context': 'https://schema.org',
    '@type': ['Church', 'PlaceOfWorship'],
    name: input.name,
    url: input.url,
  }

  if (input.alternateName) obj.alternateName = input.alternateName
  if (input.logo) obj.logo = input.logo
  if (input.image) obj.image = input.image
  if (input.telephone) obj.telephone = input.telephone
  if (input.email) obj.email = input.email
  if (input.address) obj.address = buildPlace({ name: input.name, address: input.address }).address
  if (input.geo) obj.geo = buildPlace({ name: input.name, geo: input.geo }).geo
  if (input.openingHours?.length) {
    obj.openingHoursSpecification = input.openingHours.map((h) => ({
      '@type': 'OpeningHoursSpecification',
      dayOfWeek: h.dayOfWeek,
      opens: h.opens,
      closes: h.closes,
    }))
  }
  if (input.religion) obj.religion = input.religion
  if (input.parentOrganization) {
    obj.parentOrganization = {
      '@type': 'ReligiousOrganization',
      name: input.parentOrganization.name,
      url: input.parentOrganization.url,
    }
  }
  if (input.areaServed) obj.areaServed = { '@type': 'City', name: input.areaServed.name }

  return obj
}
