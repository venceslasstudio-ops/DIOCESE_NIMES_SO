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
      style={{
        minHeight: 'calc(100svh - 72px)',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '24px 24px 40px',
        background: 'var(--c-bg)',
      }}
    >
      <div
        style={{
          width: '100%',
          maxWidth: 400,
          display: 'flex',
          flexDirection: 'column',
          gap: 28,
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
                fontSize: 26,
                fontWeight: 600,
                fontStyle: 'italic',
                color: 'var(--c-text)',
                lineHeight: 1.25,
                margin: 0,
              }}
            >
              Bienvenue à
              <br />
              Nîmes Sud-Ouest
            </h1>
            <p
              style={{
                marginTop: 10,
                color: 'var(--c-text-muted)',
                fontSize: 14,
                lineHeight: 1.55,
              }}
            >
              Connecte-toi pour participer à la vie de ta paroisse.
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
