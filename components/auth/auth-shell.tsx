import type { ReactNode } from 'react'

import { Logo } from '@/components/design-system/primitives'

/**
 * Apparence Clerk partagée : on masque le header/chrome de la carte Clerk
 * (on a déjà logo + titre maison au-dessus) et on la rend transparente pour
 * qu'elle s'intègre dans la carte glass.
 */
export const clerkAppearance = {
  elements: {
    rootBox: { width: '100%' },
    cardBox: { width: '100%', boxShadow: 'none' },
    card: { boxShadow: 'none', background: 'transparent', border: 'none', padding: 0 },
    header: { display: 'none' },
    footer: { background: 'transparent' },
  },
} as const

/** Carte glass + aurora commune aux écrans connexion / inscription. */
export function AuthShell({ subtitle, children }: { subtitle: string; children: ReactNode }) {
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
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 18 }}>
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
              {subtitle}
            </p>
          </div>
        </div>
        {children}
      </div>
    </div>
  )
}
