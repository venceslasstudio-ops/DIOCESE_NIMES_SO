export interface ArticleInput {
  headline: string
  description?: string | null
  datePublished: string
  dateModified?: string | null
  author?: { name: string } | null
  publisher?: { name: string; logo?: string | null }
  image?: string | null
  mainEntityOfPage?: string | null
}

export function buildArticle(input: ArticleInput): Record<string, unknown> {
  const obj: Record<string, unknown> = {
    '@context': 'https://schema.org',
    '@type': 'Article',
    headline: input.headline,
    datePublished: input.datePublished,
  }

  if (input.description) obj.description = input.description
  if (input.dateModified) obj.dateModified = input.dateModified
  if (input.author) obj.author = { '@type': 'Person', name: input.author.name }
  if (input.publisher) {
    const publisher: Record<string, unknown> = {
      '@type': 'Organization',
      name: input.publisher.name,
    }
    if (input.publisher.logo) {
      publisher.logo = { '@type': 'ImageObject', url: input.publisher.logo }
    }
    obj.publisher = publisher
  }
  if (input.image) obj.image = input.image
  if (input.mainEntityOfPage) obj.mainEntityOfPage = input.mainEntityOfPage

  return obj
}
