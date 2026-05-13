import type { WpPostInput } from '../provider'
import type { Evenement } from '../../../payload-types'
import { lexicalToWpHtml } from '../../../lib/lexical/to-html'
import type { LexicalRoot } from '../../../lib/payload/lexical'

export function evenementToWpInput(doc: Evenement, siteUrl: string): WpPostInput {
  const description = doc.description as LexicalRoot | undefined
  const html = lexicalToWpHtml(description)
  const canonical = `${siteUrl}/agenda/${String(doc.slug ?? doc.id)}`
  const backlink = `<p><a href="${canonical}" rel="nofollow noopener" target="_blank">Article original sur la plateforme paroissiale</a></p>`

  return {
    title: doc.titre,
    content: html + backlink,
    slug: doc.slug ?? undefined,
    categories: ['paroisses-nimes-sud'],
    tags: ['evenement'],
    eventDates: doc.dateDebut
      ? { start: new Date(doc.dateDebut), end: doc.dateFin ? new Date(doc.dateFin) : undefined }
      : undefined,
    canonicalSource: canonical,
    sourceType: 'evenement',
    sourceParoisseSlug: '',
  }
}
