import type { WpPostInput } from '../provider'
import type { Homelie } from '../../../payload-types'
import { lexicalToWpHtml } from '../../../lib/lexical/to-html'
import type { LexicalRoot } from '../../../lib/payload/lexical'

export function homelieToWpInput(doc: Homelie, siteUrl: string): WpPostInput {
  const transcript = doc.transcript as LexicalRoot | undefined
  const html = lexicalToWpHtml(transcript)
  const canonical = `${siteUrl}/homelies/${String(doc.slug ?? doc.id)}`
  const backlink = `<p><a href="${canonical}" rel="nofollow noopener" target="_blank">Article original sur la plateforme paroissiale</a></p>`

  return {
    title: doc.titre,
    content: html + backlink,
    slug: doc.slug ?? undefined,
    categories: ['paroisses-nimes-sud'],
    tags: ['homelie'],
    authorName: doc.pretre,
    canonicalSource: canonical,
    sourceType: 'homelie',
    sourceParoisseSlug: (doc.paroisse as unknown as { slug?: string } | null)?.slug ?? '',
  }
}
