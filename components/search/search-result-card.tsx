import Link from 'next/link'

import type { SearchHit } from '@/lib/search/provider'
import { renderHighlightedSnippet } from '@/lib/search/highlight-renderer'

const INDEX_LABELS: Record<string, string> = {
  annonces: 'Annonce',
  homelies: 'Homélie',
  evenements: 'Événement',
  groupes: 'Groupe',
}

const INDEX_ABBR: Record<string, string> = {
  annonces: 'A',
  homelies: 'H',
  evenements: 'E',
  groupes: 'G',
}

interface SearchResultCardProps {
  hit: SearchHit
}

export function SearchResultCard({ hit }: SearchResultCardProps) {
  const label = INDEX_LABELS[hit.indexName] ?? hit.indexName
  const abbr = INDEX_ABBR[hit.indexName] ?? '?'
  const date = new Date(hit.publishedAt * 1000).toLocaleDateString('fr-FR', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  })

  return (
    <article
      aria-label={`${label} : ${hit.title}`}
      className="group border-border bg-card hover:border-primary/40 rounded-xl border p-4 transition-all hover:shadow-sm"
    >
      <Link
        href={hit.url}
        className="focus-visible:ring-primary block rounded-lg focus:outline-none focus-visible:ring-2"
      >
        <div className="flex items-start gap-3">
          <span
            aria-hidden="true"
            className="bg-primary/10 text-primary flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-md text-xs font-bold"
          >
            {abbr}
          </span>
          <div className="min-w-0 flex-1">
            <h3 className="text-foreground group-hover:text-primary text-base leading-snug font-semibold transition-colors">
              {renderHighlightedSnippet(hit.title)}
            </h3>
            {hit.snippet ? (
              <p className="text-muted-foreground mt-1 line-clamp-2 text-sm">
                {renderHighlightedSnippet(hit.snippet)}
              </p>
            ) : null}
            <div className="mt-2 flex flex-wrap items-center gap-2">
              <span className="text-muted-foreground border-border rounded-full border px-2 py-0.5 text-[10px] font-medium tracking-wider uppercase">
                {label}
              </span>
              {hit.paroisseSlug ? (
                <span className="bg-muted text-muted-foreground rounded-full px-2 py-0.5 text-[10px]">
                  {hit.paroisseSlug}
                </span>
              ) : null}
              <time
                dateTime={new Date(hit.publishedAt * 1000).toISOString()}
                className="text-muted-foreground/70 ml-auto text-[10px]"
              >
                {date}
              </time>
            </div>
          </div>
        </div>
      </Link>
    </article>
  )
}
