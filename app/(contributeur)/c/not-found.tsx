import Link from 'next/link'

import { CFrame } from '@/components/contributeur/primitives'

export const dynamic = 'force-dynamic'

/** 404 propre à l'espace contributeur (B8, audit 2026-06-19) : toute page
 *  introuvable sous /c reste dans le shell contributeur au lieu de servir le
 *  404 du frontend public. */
export default function ContributeurNotFound() {
  return (
    <CFrame>
      <main
        style={{
          minHeight: '100dvh',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 16,
          padding: '24px',
          textAlign: 'center',
          // CFrame devient une grille en desktop : sans top bar/rail, on
          // s'étend sur toute la grille pour rester centré (sinon le contenu
          // tombe dans la colonne du rail).
          gridColumn: '1 / -1',
          gridRow: '1 / -1',
        }}
      >
        <p
          style={{
            fontSize: 13,
            fontWeight: 600,
            color: 'var(--c-text-muted)',
            letterSpacing: '0.04em',
          }}
        >
          Erreur 404
        </p>
        <h1
          style={{
            fontFamily: 'var(--ff-display)',
            fontSize: 28,
            fontWeight: 600,
            letterSpacing: '-0.03em',
            color: 'var(--c-text)',
            maxWidth: 320,
            margin: 0,
          }}
        >
          Cette page n’existe pas
        </h1>
        <p style={{ fontSize: 15, lineHeight: 1.55, color: 'var(--c-text-muted)', maxWidth: 320 }}>
          La page demandée a peut-être été déplacée ou n’existe plus dans l’espace contributeur.
        </p>
        <Link
          href="/c"
          style={{
            marginTop: 8,
            display: 'inline-flex',
            alignItems: 'center',
            justifyContent: 'center',
            minHeight: 44,
            padding: '0 20px',
            borderRadius: 12,
            background: 'var(--c-primary)',
            color: '#ffffff',
            fontSize: 15,
            fontWeight: 600,
            textDecoration: 'none',
          }}
        >
          Retour au tableau de bord
        </Link>
      </main>
    </CFrame>
  )
}
