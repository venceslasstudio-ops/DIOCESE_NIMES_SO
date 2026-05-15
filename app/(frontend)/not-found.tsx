import type { Metadata } from 'next'
import Link from 'next/link'
import { I } from '@/components/design-system/primitives'

export const metadata: Metadata = {
  title: 'Page introuvable',
  robots: { index: false },
}

export default function NotFound() {
  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        minHeight: '100dvh',
        padding: 24,
        textAlign: 'center',
      }}
    >
      {/* 404 géant Playfair */}
      <div
        style={{
          fontFamily: 'var(--ff-display)',
          fontSize: 96,
          fontWeight: 600,
          color: 'var(--c-neutral-200)',
          lineHeight: 1,
        }}
        aria-hidden="true"
      >
        404
      </div>

      {/* Titre */}
      <h1
        style={{
          fontFamily: 'var(--ff-display)',
          fontSize: 22,
          fontWeight: 600,
          lineHeight: 1.1,
          letterSpacing: '-0.02em',
          color: 'var(--c-text)',
          margin: 0,
          marginTop: 8,
          textAlign: 'center',
        }}
      >
        Cette page n&apos;existe pas
      </h1>

      {/* Description */}
      <p
        style={{
          textAlign: 'center',
          color: 'var(--c-text-muted)',
          fontSize: 14,
          marginTop: 12,
          maxWidth: 280,
        }}
      >
        Le lien est peut-être périmé, ou la page a été déplacée.
      </p>

      {/* Bouton retour */}
      <Link
        href="/"
        style={{
          marginTop: 24,
          display: 'inline-flex',
          alignItems: 'center',
          gap: 8,
          padding: '12px 20px',
          borderRadius: 'var(--r-3)',
          background: 'var(--c-secondary)',
          color: '#fff',
          fontSize: 14,
          fontWeight: 600,
          textDecoration: 'none',
        }}
      >
        <I.home size={18} aria-hidden="true" />
        Retour à l&apos;accueil
      </Link>
    </div>
  )
}
