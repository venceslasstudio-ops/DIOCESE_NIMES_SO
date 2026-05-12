import { buildArticle, type ArticleInput } from './build-article'

export interface AudioObjectInput {
  contentUrl: string
  encodingFormat?: string
  duration?: string // ISO 8601, ex: PT15M
}

export interface BlogPostingInput extends ArticleInput {
  audio?: AudioObjectInput | null
}

export function buildBlogPosting(input: BlogPostingInput): Record<string, unknown> {
  const base = buildArticle(input)
  base['@type'] = 'BlogPosting'

  if (input.audio) {
    base.audio = {
      '@type': 'AudioObject',
      contentUrl: input.audio.contentUrl,
      encodingFormat: input.audio.encodingFormat ?? 'audio/mpeg',
      ...(input.audio.duration ? { duration: input.audio.duration } : {}),
    }
  }

  return base
}
