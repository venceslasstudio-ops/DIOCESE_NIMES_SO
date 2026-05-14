import type { Metadata } from 'next'
import Image from 'next/image'

import { LoginForm } from '@/components/auth/login-form'
import { DevBypassPanel } from '@/components/auth/dev-bypass-panel'
import { getBranding } from '@/lib/payload/getBranding'
import { getEnv } from '@/lib/env'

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
  const branding = await getBranding().catch(() => null)
  const env = getEnv()
  const isDev = env.ENABLE_DEV_AUTH && env.NODE_ENV !== 'production'
  const safeNext = (() => {
    const n = params.next
    if (!n || !n.startsWith('/') || n.startsWith('//')) return '/'
    return n
  })()

  const appName = branding?.appName ?? 'Paroisse Nîmes Sud-Ouest'
  const logoUrl = branding?.logoMainUrl ?? null

  const cguUrl = '/mentions-legales' as const
  const privacyUrl = '/confidentialite' as const

  return (
    <div className="flex min-h-[calc(100svh-72px)] items-center justify-center px-4 py-8">
      <div className="w-full max-w-[400px]">
        {/* Gradient border shell */}
        <div
          className="rounded-2xl p-px"
          style={{
            background:
              'linear-gradient(135deg, var(--color-primary), var(--color-tertiary), var(--color-secondary))',
          }}
        >
          <div className="rounded-2xl bg-[var(--color-background)] px-6 py-8">
            {/* Logo */}
            <div className="mb-6 flex justify-center">
              {logoUrl ? (
                <Image
                  src={logoUrl}
                  alt={`Logo ${appName}`}
                  className="h-16 w-auto object-contain"
                  width={64}
                  height={64}
                  unoptimized
                />
              ) : (
                <div
                  aria-hidden="true"
                  className="flex h-16 w-16 items-center justify-center rounded-full bg-[var(--color-primary)]/20 text-3xl"
                >
                  ✝
                </div>
              )}
            </div>

            <h1
              className="font-display mb-2 text-center text-2xl font-semibold text-[var(--color-text-primary)]"
              style={{ fontFamily: 'var(--font-display, serif)' }}
            >
              Connexion
            </h1>

            <p className="mb-8 text-center text-sm text-[var(--color-text-primary)]/70">
              Pour commenter, recevoir les annonces, et participer à la communauté.
            </p>

            <LoginForm next={params.next} initialError={params.error} privacyUrl={privacyUrl} />
            {isDev ? <DevBypassPanel next={safeNext} /> : null}
          </div>
        </div>

        {/* Footer liens légaux */}
        <div className="mt-4 flex justify-center gap-4 text-xs text-[var(--color-text-primary)]/50">
          <a href={cguUrl} className="underline-offset-2 hover:underline">
            Mentions légales
          </a>
          <a href={privacyUrl} className="underline-offset-2 hover:underline">
            Politique de confidentialité
          </a>
        </div>
      </div>
    </div>
  )
}
