import Link from 'next/link'

import { LexicalRenderer } from '@/lib/lexical/render'
import type { LexicalRoot } from '@/lib/payload/lexical'

interface LegalPageLayoutProps {
  title: string
  content: unknown
  version: string | null | undefined
  entreeEnVigueur: string | null | undefined
  historiquePath: string
}

export function LegalPageLayout({
  title,
  content,
  version,
  entreeEnVigueur,
  historiquePath,
}: LegalPageLayoutProps) {
  const dateFormatted =
    entreeEnVigueur && typeof entreeEnVigueur === 'string'
      ? new Date(entreeEnVigueur).toLocaleDateString('fr-FR')
      : '—'

  return (
    <main className="mx-auto max-w-3xl px-4 py-10">
      <h1 className="font-display text-2xl font-bold text-[var(--color-text-primary)]">{title}</h1>

      <div className="prose mt-6 max-w-none text-[var(--color-text-primary)]">
        <LexicalRenderer content={content as LexicalRoot} className="space-y-4" />
      </div>

      <footer className="mt-10 border-t border-[var(--color-border)] pt-6 text-sm text-[var(--color-text-primary)]/60">
        <p>
          Version {version ?? '—'} — en vigueur depuis le {dateFormatted}
        </p>
        <p className="mt-2">
          <Link
            href={historiquePath}
            className="text-[var(--color-primary)] underline-offset-2 hover:underline"
          >
            Voir l&apos;historique des versions
          </Link>
        </p>
      </footer>
    </main>
  )
}
