import type { WithSchemaContext } from './types'

export interface OrganizationInput {
  name: string
  url: string
  logo?: string | null
  image?: string | null
  description?: string | null
  sameAs?: string[]
}

export function buildOrganization(
  input: OrganizationInput,
): WithSchemaContext<Record<string, unknown>> {
  const obj: Record<string, unknown> = {
    '@context': 'https://schema.org',
    '@type': 'Organization',
    name: input.name,
    url: input.url,
  }

  if (input.logo) obj.logo = input.logo
  if (input.image) obj.image = input.image
  if (input.description) obj.description = input.description
  if (input.sameAs?.length) obj.sameAs = input.sameAs

  return obj as WithSchemaContext<Record<string, unknown>>
}
