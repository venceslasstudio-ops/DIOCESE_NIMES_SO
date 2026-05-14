import Link from 'next/link'

import { LexicalRenderer } from '@/lib/lexical/render'
import type { LexicalRoot } from '@/lib/payload/lexical'

export interface HistoryEntry {
  version: string | null | undefined
  entreeEnVigueur: string | null | undefined
  contenu?: LexicalRoot
  publieAt?: string | null | undefined
}

interface LegalHistoriqueLayoutProps {
  title: string
  backPath: string
  entries: unknown[]
}

export function LegalHistoriqueLayout({ title, backPath, entries }: LegalHistoriqueLayoutProps) {
  const typed = entries as HistoryEntry[]
  const sorted = [...typed].reverse()

  return (
    <main className="mx-auto max-w-3xl px-4 py-10">
      <Link
        href={backPath}
        className="text-sm text-[var(--color-primary)] underline-offset-2 hover:underline"
      >
        ← Retour
      </Link>

      <h1 className="font-display mt-4 text-2xl font-bold text-[var(--color-text-primary)]">
        Historique — {title}
      </h1>

      <div className="mt-6 space-y-8">
        {sorted.map((entry, i) => {
          const date =
            entry.entreeEnVigueur && typeof entry.entreeEnVigueur === 'string'
              ? new Date(entry.entreeEnVigueur).toLocaleDateString('fr-FR')
              : '—'
          const publie =
            entry.publieAt && typeof entry.publieAt === 'string'
              ? new Date(entry.publieAt).toLocaleDateString('fr-FR')
              : '—'

          return (
            <article
              key={i}
              className="border-t border-[var(--color-border)] pt-6"
              aria-labelledby={`hist-${String(i)}`}
            >
              <h2
                id={`hist-${String(i)}`}
                className="font-display text-lg font-semibold text-[var(--color-text-primary)]"
              >
                Version {entry.version ?? '—'}
              </h2>
              <p className="mt-1 text-sm text-[var(--color-text-primary)]/60">
                En vigueur depuis le {date} — publiée le {publie}
              </p>
              {entry.contenu ? (
                <div className="prose mt-4 max-w-none text-[var(--color-text-primary)]">
                  <LexicalRenderer content={entry.contenu} className="space-y-4" />
                </div>
              ) : null}
            </article>
          )
        })}
      </div>
    </main>
  )
}
