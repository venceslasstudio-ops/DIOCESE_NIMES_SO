import type { Metadata } from 'next'

import { LoginForm } from '@/components/auth/login-form'
import { DevBypassPanel } from '@/components/auth/dev-bypass-panel'
import { Logo } from '@/components/design-system/primitives'
import { getBranding } from '@/lib/payload/getBranding'
import { getEnv } from '@/lib/env'

export const dynamic = 'force-dynamic'

export const metadata: Metadata = {
  title: 'Connexion',
  robots: { index: false },
}

export default async function ConnexionPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string; error?: string }>
}) {
  const params = await searchParams
  await getBranding().catch(() => null)
  const env = getEnv()
  const isDev = env.ENABLE_DEV_AUTH && env.NODE_ENV !== 'production'
  const safeNext = (() => {
    const n = params.next
    if (!n || !n.startsWith('/') || n.startsWith('//')) return '/'
    return n
  })()

  // Liens légaux : les routes /cgu et /politique-de-confidentialite sont les
  // canoniques. /mentions-legales et /confidentialite (404) étaient des
  // pointeurs cassés issus d'un refactor antérieur — fix bug B1.
  const cguUrl = '/cgu' as const
  const privacyUrl = '/politique-de-confidentialite' as const

  return (
    <div
      className="aurora"
      style={{
        minHeight: '100svh',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '40px 24px 48px',
        width: '100vw',
        marginLeft: 'calc(50% - 50vw)',
      }}
    >
      <div
        className="glass"
        style={{
          width: '100%',
          maxWidth: 420,
          display: 'flex',
          flexDirection: 'column',
          gap: 28,
          borderRadius: 'var(--r-6)',
          padding: '32px 24px 28px',
          boxShadow: 'var(--sh-3)',
        }}
      >
        {/* Logo + title block */}
        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            gap: 18,
          }}
        >
          <Logo size={72} />
          <div style={{ textAlign: 'center' }}>
            <h1
              style={{
                fontFamily: 'var(--ff-display)',
                fontSize: 30,
                fontWeight: 600,
                letterSpacing: '-0.03em',
                color: 'var(--c-text)',
                lineHeight: 1.15,
                margin: 0,
              }}
            >
              Bienvenue à<br />
              <span className="accent-serif" style={{ fontSize: 34 }}>
                Nîmes Sud-Ouest
              </span>
            </h1>
            <p
              style={{
                marginTop: 10,
                color: 'var(--c-text-muted)',
                fontSize: 14,
                lineHeight: 1.55,
              }}
            >
              Connectez-vous pour participer à la vie de votre paroisse.
            </p>
          </div>
        </div>

        {/* Auth form */}
        <LoginForm
          next={params.next}
          initialError={params.error}
          privacyUrl={privacyUrl}
          cguUrl={cguUrl}
        />

        {isDev ? <DevBypassPanel next={safeNext} /> : null}
      </div>
    </div>
  )
}
