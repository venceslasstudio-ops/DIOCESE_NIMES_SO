import type { Metadata } from 'next'

import { getSetting } from '../../lib/data/get-settings'

export const dynamic = 'force-dynamic'

export const metadata: Metadata = {
  title: 'Maintenance en cours',
  description:
    'Le site est temporairement en maintenance. Nous serons de retour dans quelques minutes.',
  robots: { index: false, follow: false },
}

export default async function MaintenancePage() {
  const settings = await getSetting().catch(() => null)
  // `maintenance_message` est un JSONB Lexical — on l'affiche en raw fallback
  // si on n'a pas le serializer Lexical disponible côté paroissien. Le repo
  // principal a un serializer dans `lib/payload/serialize.ts` mais on garde
  // le bundle léger ici.
  const rawMessage = settings?.enableMaintenance ?? null

  return (
    <div
      style={{
        minHeight: '100dvh',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '32px 24px',
        gap: 16,
        textAlign: 'center',
      }}
    >
      <h1
        style={{
          fontFamily: 'var(--ff-display)',
          fontSize: 'clamp(28px, 6vw, 40px)',
          fontWeight: 600,
          color: 'var(--c-text)',
        }}
      >
        Maintenance en cours
      </h1>
      <p style={{ color: 'var(--c-text-muted)', fontSize: 15, maxWidth: 480 }}>
        Le site des paroisses Nîmes Sud-Ouest est temporairement indisponible le temps d&apos;une
        opération technique. Nous serons de retour très vite — merci de votre patience.
      </p>
      {settings?.urgencyPhone ? (
        <div
          style={{
            marginTop: 24,
            padding: '14px 18px',
            borderRadius: 'var(--r-3)',
            background: 'var(--c-or-soft)',
            color: 'var(--c-text)',
            fontSize: 14,
          }}
        >
          <strong>{settings.urgencyLabel ?? 'Urgence pastorale'}</strong>{' '}
          <a href={`tel:${settings.urgencyPhone}`} style={{ color: 'inherit', fontWeight: 600 }}>
            {settings.urgencyPhone}
          </a>
        </div>
      ) : null}
      {/* rawMessage est un Lexical JSONB — non rendu ici pour rester light */}
      {rawMessage ? null : null}
    </div>
  )
}
