export interface WebsiteInput {
  name: string
  url: string
  searchUrl?: string | null
}

export function buildWebsite(input: WebsiteInput): Record<string, unknown> {
  const obj: Record<string, unknown> = {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    name: input.name,
    url: input.url,
  }

  if (input.searchUrl) {
    obj.potentialAction = {
      '@type': 'SearchAction',
      target: {
        '@type': 'EntryPoint',
        urlTemplate: input.searchUrl,
      },
      'query-input': 'required name=search_term_string',
    }
  }

  return obj
}
