import { redirect } from 'next/navigation'
import { getPayload } from 'payload'
import config from '@payload-config'

import { getCurrentUser } from '@/lib/auth/getCurrentUser'
import { VerificationRequestForm } from './verification-request-form'

export const dynamic = 'force-dynamic'

export const metadata = {
  title: 'Demande de vérification — Paramètres',
  robots: 'noindex',
}

export default async function VerificationDemandePage() {
  const user = await getCurrentUser()
  if (!user) {
    redirect('/connexion?next=/parametres/verification/demande')
  }

  if (user.verifie === true) {
    redirect('/parametres/verification')
  }

  const payload = await getPayload({ config })
  const { docs: rawParoisses } = await payload.find({
    collection: 'paroisses',
    limit: 50,
    depth: 0,
    select: { id: true, nom: true },
    overrideAccess: true,
  })
  const paroisses = rawParoisses as unknown as { id: number; nom: string }[]

  return (
    <main role="main" style={{ padding: '0 16px', paddingBottom: 90 }}>
      <h1 className="sr-only">Demande de vérification</h1>
      {/* ── Hero card ── */}
      <div
        className="card"
        style={{
          marginTop: 8,
          padding: 18,
          background: 'linear-gradient(160deg, #ECF4E5 0%, var(--c-surface) 100%)',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <div
            aria-hidden="true"
            style={{
              width: 56,
              height: 56,
              borderRadius: '50%',
              background: 'var(--c-secondary)',
              color: '#fff',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              flexShrink: 0,
            }}
          >
            <svg
              width={28}
              height={28}
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth={1.6}
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="m12 3 2.4 1.8 3 .2.2 3L19.4 10 17.6 12.4l.2 3-3 .2L12 17.4 9.6 15.6l-3-.2-.2-3L4.6 10l1.8-2.4-.2-3 3-.2z" />
              <path d="m8.5 12 2.5 2.5 4.5-5" />
            </svg>
          </div>
          <div>
            <div style={{ fontFamily: 'var(--ff-display)', fontSize: 18, fontWeight: 500 }}>
              Demande de vérification
            </div>
            <div style={{ fontSize: 12, color: 'var(--c-text-muted)', marginTop: 2 }}>
              Pour participer pleinement à la communauté.
            </div>
          </div>
        </div>
        <p
          style={{
            fontSize: 13,
            color: 'var(--c-text-secondary)',
            marginTop: 14,
            lineHeight: 1.55,
          }}
        >
          La vérification vous permet de commenter, vous inscrire à des événements, envoyer des
          messages et prendre des missions bénévoles. Un modérateur examine votre demande sous 48 h.
        </p>
      </div>

      {/* ── Form ── */}
      <VerificationRequestForm
        paroisses={paroisses}
        defaultParoisseId={typeof user.paroisse === 'number' ? user.paroisse : null}
        defaultNom={user.nom}
      />
    </main>
  )
}
