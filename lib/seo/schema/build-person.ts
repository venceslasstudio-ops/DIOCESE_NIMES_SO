export interface PersonInput {
  name: string
  jobTitle?: string | null
  affiliation?: { name: string; url: string } | null
  image?: string | null
  url: string
  description?: string | null
}

export function buildPerson(input: PersonInput): Record<string, unknown> {
  const obj: Record<string, unknown> = {
    '@context': 'https://schema.org',
    '@type': 'Person',
    name: input.name,
    url: input.url,
  }

  if (input.jobTitle) obj.jobTitle = input.jobTitle
  if (input.affiliation) {
    obj.affiliation = {
      '@type': 'Church',
      name: input.affiliation.name,
      url: input.affiliation.url,
    }
  }
  if (input.image) obj.image = input.image
  if (input.description) obj.description = input.description

  return obj
}
