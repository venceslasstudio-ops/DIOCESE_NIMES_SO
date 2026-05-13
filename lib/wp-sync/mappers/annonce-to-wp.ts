import type { WpPostInput } from '../provider'
import type { Annonce } from '../../../payload-types'
import { lexicalToWpHtml } from '../../../lib/lexical/to-html'
import type { LexicalRoot } from '../../../lib/payload/lexical'

export function annonceToWpInput(doc: Annonce, siteUrl: string): WpPostInput {
  const contenu = doc.contenu as LexicalRoot | undefined
  const html = lexicalToWpHtml(contenu)
  const canonical = `${siteUrl}/annonces/${String(doc.slug ?? doc.id)}`
  const backlink = `<p><a href="${canonical}" rel="nofollow noopener" target="_blank">Article original sur la plateforme paroissiale</a></p>`

  return {
    title: doc.titre,
    content: html + backlink,
    excerpt: doc.extrait ?? undefined,
    slug: doc.slug ?? undefined,
    categories: ['paroisses-nimes-sud'],
    tags: ['annonce'],
    canonicalSource: canonical,
    sourceType: 'annonce',
    sourceParoisseSlug: (doc.paroisse as unknown as { slug?: string } | null)?.slug ?? '',
  }
}
