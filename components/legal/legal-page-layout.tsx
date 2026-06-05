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
  const hasMeta = Boolean(version ?? entreeEnVigueur)
  const dateFormatted =
    entreeEnVigueur && typeof entreeEnVigueur === 'string'
      ? new Date(entreeEnVigueur).toLocaleDateString('fr-FR')
      : null
  const hasContent =
    Boolean(content) &&
    typeof content === 'object' &&
    content !== null &&
    'root' in (content as Record<string, unknown>)

  return (
    <main
      className="mx-auto px-5 py-8"
      style={{ maxWidth: '68ch', paddingBottom: 'calc(96px + env(safe-area-inset-bottom))' }}
    >
      <header style={{ display: 'flex', flexDirection: 'column', gap: 8, marginBottom: 24 }}>
        <p
          className="text-label"
          style={{
            color: 'var(--c-sage)',
            letterSpacing: '0.14em',
            fontWeight: 500,
            margin: 0,
          }}
        >
          Document légal
        </p>
        <h1
          style={{
            fontFamily: 'var(--ff-display)',
            fontSize: 'clamp(28px, 6vw, 36px)',
            fontWeight: 500,
            lineHeight: 1.1,
            letterSpacing: '-0.02em',
            color: 'var(--c-text)',
            margin: 0,
            textWrap: 'balance',
            fontVariationSettings: '"opsz" 144',
          }}
        >
          {title}
        </h1>
        {hasMeta ? (
          <div
            style={{
              display: 'flex',
              flexWrap: 'wrap',
              justifyContent: 'space-between',
              alignItems: 'center',
              gap: 12,
              padding: '10px 14px',
              marginTop: 14,
              borderRadius: 'var(--r-3)',
              background: 'var(--c-bg-warm)',
              border: '1px solid var(--c-border)',
              fontSize: 13,
              color: 'var(--c-text-secondary)',
            }}
          >
            <span>
              Version <strong style={{ color: 'var(--c-text)' }}>{version ?? '—'}</strong>
            </span>
            {dateFormatted ? (
              <>
                <span aria-hidden="true" style={{ color: 'var(--c-text-muted)' }}>
                  ·
                </span>
                <span>
                  En vigueur depuis le{' '}
                  <strong style={{ color: 'var(--c-text)' }}>{dateFormatted}</strong>
                </span>
              </>
            ) : null}
          </div>
        ) : null}
      </header>

      {hasContent ? (
        <div className="prose max-w-none" style={{ color: 'var(--c-text)' }}>
          <LexicalRenderer content={content as LexicalRoot} className="space-y-4" />
        </div>
      ) : (
        <p
          style={{
            fontFamily: 'var(--ff-display)',
            fontStyle: 'italic',
            fontSize: 17,
            color: 'var(--c-text-muted)',
            textAlign: 'center',
            padding: '32px 0',
            margin: 0,
          }}
        >
          Document en cours de rédaction.
        </p>
      )}

      <footer
        style={{
          marginTop: 32,
          paddingTop: 16,
          borderTop: '1px solid var(--c-divider)',
        }}
      >
        <Link
          href={historiquePath}
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: 6,
            fontSize: 13,
            fontWeight: 500,
            color: 'var(--c-primary)',
            textDecoration: 'underline',
            textUnderlineOffset: 3,
          }}
        >
          Voir l&apos;historique des versions →
        </Link>
      </footer>
    </main>
  )
}
