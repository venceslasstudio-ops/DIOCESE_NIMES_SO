import { redirect } from 'next/navigation'
import { getPayload } from 'payload'
import config from '@payload-config'
import Link from 'next/link'

import { getCurrentUser } from '@/lib/auth/getCurrentUser'

export const dynamic = 'force-dynamic'

export const metadata = {
  title: 'Vérification — Paramètres',
  robots: 'noindex',
}

export default async function VerificationPage() {
  const user = await getCurrentUser()
  if (!user) {
    redirect('/connexion?next=/parametres/verification')
  }

  const payload = await getPayload({ config })

  const { docs } = await payload.find({
    collection: 'verification-requests',
    where: { user: { equals: user.id } },
    sort: '-createdAt',
    limit: 1,
    depth: 1,
    overrideAccess: true,
  })
  const latestRequest = docs[0] as
    | {
        id: number
        status: 'en_attente' | 'en_traitement' | 'accepte' | 'refuse' | 'retire'
        createdAt?: string
        decidedAt?: string
        motifRefus?: string | null
      }
    | undefined

  const isVerified = user.verifie === true
  const hasPending =
    latestRequest &&
    (latestRequest.status === 'en_attente' || latestRequest.status === 'en_traitement')
  const wasRejected = latestRequest?.status === 'refuse'

  /* ─── Délai 48h après refus ─── */
  let rejectedBlockedUntil: Date | null = null
  if (wasRejected && latestRequest.decidedAt) {
    const decidedAt = new Date(latestRequest.decidedAt)
    rejectedBlockedUntil = new Date(decidedAt.getTime() + 48 * 60 * 60 * 1000)
  }
  const isBlocked = rejectedBlockedUntil ? rejectedBlockedUntil > new Date() : false

  return (
    <main role="main" style={{ padding: '0 16px', paddingBottom: 90 }}>
      <h1 className="sr-only">Vérification du compte</h1>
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
            {/* verified icon */}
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
              {isVerified ? 'Compte vérifié ✓' : 'Demande de vérification'}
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
          {isVerified
            ? 'Votre compte est vérifié. Vous avez accès à toutes les fonctionnalités : commenter, vous inscrire aux événements, envoyer des messages et prendre des missions bénévoles.'
            : 'La vérification vous permet de commenter, vous inscrire à des événements, envoyer des messages et prendre des missions bénévoles. Un modérateur examine votre demande sous 48 h.'}
        </p>
      </div>

      {/* ── Verified: listing des bénéfices ── */}
      {isVerified ? (
        <div className="card" style={{ marginTop: 12, padding: 0, overflow: 'hidden' }}>
          {[
            'Commenter et réagir aux contenus',
            'Soumettre des intentions de prière publiques',
            "S'inscrire aux événements",
            'Recevoir et envoyer des messages privés',
            'Apparaître dans la vie de la paroisse',
            'Prendre des missions de bénévolat',
          ].map((benefit, i, arr) => (
            <div
              key={benefit}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 10,
                padding: '12px 14px',
                borderBottom: i < arr.length - 1 ? '0.5px solid var(--c-divider)' : 'none',
                fontSize: 13.5,
              }}
            >
              <svg
                width={16}
                height={16}
                viewBox="0 0 24 24"
                fill="none"
                stroke="var(--c-secondary)"
                strokeWidth={2}
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M5 12.5 9.5 17 19 7" />
              </svg>
              {benefit}
            </div>
          ))}
        </div>
      ) : hasPending ? (
        /* ── Pending ── */
        <div className="card" style={{ marginTop: 12, padding: 14 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <svg
              width={18}
              height={18}
              viewBox="0 0 24 24"
              fill="none"
              stroke="var(--c-or)"
              strokeWidth={1.6}
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <circle cx="12" cy="12" r="9" />
              <path d="M12 7v5l3.5 2" />
            </svg>
            <span style={{ fontSize: 14, fontWeight: 600 }}>Demande en cours d&apos;examen</span>
          </div>
          <p style={{ marginTop: 8, fontSize: 13, color: 'var(--c-text-muted)', lineHeight: 1.5 }}>
            Votre demande a été transmise au modérateur. Vous recevrez une notification sous 48 h.
          </p>
          {latestRequest.createdAt ? (
            <p
              style={{
                marginTop: 6,
                fontSize: 11,
                color: 'var(--c-text-faint)',
                fontFamily: 'var(--ff-mono)',
              }}
            >
              Envoyée le {new Date(latestRequest.createdAt).toLocaleDateString('fr-FR')}
            </p>
          ) : null}
        </div>
      ) : wasRejected ? (
        /* ── Rejected ── */
        <div className="card" style={{ marginTop: 12, padding: 14 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 8 }}>
            <svg
              width={18}
              height={18}
              viewBox="0 0 24 24"
              fill="none"
              stroke="var(--c-urgent)"
              strokeWidth={1.6}
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <circle cx="12" cy="12" r="9" />
              <path d="m5.5 5.5 13 13" />
            </svg>
            <span style={{ fontSize: 14, fontWeight: 600 }}>Demande refusée</span>
          </div>
          {latestRequest.motifRefus ? (
            <p
              style={{
                fontSize: 13,
                color: 'var(--c-text-secondary)',
                lineHeight: 1.5,
                marginBottom: 8,
              }}
            >
              Motif : {latestRequest.motifRefus}
            </p>
          ) : null}
          {isBlocked && rejectedBlockedUntil ? (
            <p style={{ fontSize: 12, color: 'var(--c-text-muted)', lineHeight: 1.5 }}>
              Vous pourrez refaire une demande le{' '}
              {rejectedBlockedUntil.toLocaleDateString('fr-FR', { day: 'numeric', month: 'long' })}{' '}
              à{' '}
              {rejectedBlockedUntil.toLocaleTimeString('fr-FR', {
                hour: '2-digit',
                minute: '2-digit',
              })}
              .
            </p>
          ) : (
            <Link
              href="/parametres/verification/demande"
              className="btn btn-primary"
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 6,
                marginTop: 4,
                fontSize: 13,
                padding: '10px 16px',
                textDecoration: 'none',
              }}
            >
              Refaire une demande
            </Link>
          )}
        </div>
      ) : (
        /* ── Unverified → CTA ── */
        <div style={{ marginTop: 14 }}>
          <Link
            href="/parametres/verification/demande"
            className="btn btn-primary btn-block"
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 6,
              fontSize: 14,
              padding: '12px',
              textDecoration: 'none',
            }}
          >
            <svg
              width={16}
              height={16}
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth={1.6}
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M22 2 11 13M22 2l-7 20-4-9-9-4z" />
            </svg>
            Envoyer ma demande
          </Link>
          <p style={{ fontSize: 11, color: 'var(--c-text-muted)', marginTop: 14, lineHeight: 1.5 }}>
            En cas de refus, un délai de 48 h s&apos;applique avant une nouvelle tentative. Maximum
            2 demandes par 24 h.
          </p>
        </div>
      )}
    </main>
  )
}
