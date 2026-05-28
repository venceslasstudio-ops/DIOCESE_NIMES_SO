import Link from 'next/link'

export const dynamic = 'force-dynamic'

export default function HomePage() {
  return (
    <main
      style={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        minHeight: '100vh',
        padding: '2rem',
        textAlign: 'center',
        gap: '1rem',
      }}
    >
      <h1
        style={{
          fontSize: 'clamp(2rem, 6vw, 3.5rem)',
          fontWeight: 600,
          color: 'var(--color-primary)',
          letterSpacing: '-0.02em',
        }}
      >
        Paroisse Nîmes Sud-Ouest
      </h1>
      <p style={{ fontSize: '1.125rem', maxWidth: 600, opacity: 0.7 }}>
        Walking skeleton &mdash; l&apos;app paroissien est en cours d&apos;assemblage.
      </p>
      <p style={{ fontSize: '0.875rem', opacity: 0.5 }}>
        Cette page valide que le pipeline de déploiement Cloudflare Workers Free fonctionne.
      </p>
      <Link
        href="/api/health"
        style={{
          marginTop: '2rem',
          padding: '0.5rem 1rem',
          background: 'var(--color-primary)',
          color: '#fff',
          textDecoration: 'none',
          borderRadius: '0.5rem',
        }}
      >
        Vérifier l&apos;API /api/health
      </Link>
    </main>
  )
}
