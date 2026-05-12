export interface PostalAddressInput {
  streetAddress?: string | null
  addressLocality: string
  postalCode?: string | null
  addressCountry?: string
}

export interface GeoCoordinatesInput {
  latitude: number
  longitude: number
}

export function buildPostalAddress(input: PostalAddressInput): Record<string, unknown> {
  const obj: Record<string, unknown> = {
    '@type': 'PostalAddress',
    addressLocality: input.addressLocality,
  }
  if (input.streetAddress) obj.streetAddress = input.streetAddress
  if (input.postalCode) obj.postalCode = input.postalCode
  if (input.addressCountry) obj.addressCountry = input.addressCountry
  return obj
}

export function buildGeoCoordinates(input: GeoCoordinatesInput): Record<string, unknown> {
  return {
    '@type': 'GeoCoordinates',
    latitude: input.latitude,
    longitude: input.longitude,
  }
}

export interface PlaceInput {
  name: string
  address?: PostalAddressInput | null
  geo?: GeoCoordinatesInput | null
}

export function buildPlace(input: PlaceInput): Record<string, unknown> {
  const obj: Record<string, unknown> = {
    '@type': 'Place',
    name: input.name,
  }
  if (input.address) obj.address = buildPostalAddress(input.address)
  if (input.geo) obj.geo = buildGeoCoordinates(input.geo)
  return obj
}
