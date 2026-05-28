import type { Metadata } from 'next'
import Link from 'next/link'

import { getCurrentUser } from '@/lib/auth/get-current-user'
import { signOut } from '@/lib/auth/actions'
import { Wordmark } from '@/components/design-system/primitives'

export const dynamic = 'force-dynamic'

export const metadata: Metadata = {
  title: 'Paramètres — Nîmes Sud-Ouest',
  description: 'Préférences personnelles, notifications, confidentialité.',
}

export default async function ParametresPage() {
  const user = await getCurrentUser()

  return (
    <div className="par-page">
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: 10,
          padding: '8px 0 4px',
        }}
      >
        <Wordmark />
        <span style={{ marginLeft: 'auto' }} className="micro">
          Paramètres
        </span>
      </div>

      <h1 className="par-section-title">Paramètres</h1>

      {user ? (
        <>
          <div
            style={{
              margin: '8px 0 14px',
              padding: 18,
              borderRadius: 'var(--r-4)',
              background: 'var(--c-neutral-50)',
              border: '1px solid var(--c-border)',
            }}
          >
            <div
              style={{
                fontFamily: 'var(--ff-display)',
                fontSize: 18,
                fontWeight: 600,
                color: 'var(--c-text)',
                marginBottom: 4,
              }}
            >
              {user.name}
            </div>
            <div style={{ fontSize: 13, color: 'var(--c-text-muted)' }}>{user.email}</div>
            {user.role ? (
              <div style={{ marginTop: 8 }}>
                <span className="pill">{user.role}</span>
              </div>
            ) : null}
          </div>

          <form action={signOut}>
            <button
              type="submit"
              className="btn btn-secondary btn-block"
              style={{ marginBottom: 14 }}
            >
              Se déconnecter
            </button>
          </form>
        </>
      ) : (
        <div
          style={{
            margin: '8px 0 14px',
            padding: 18,
            borderRadius: 'var(--r-4)',
            background: 'var(--c-neutral-50)',
            border: '1px solid var(--c-border)',
          }}
        >
          <div
            style={{
              fontFamily: 'var(--ff-display)',
              fontSize: 17,
              fontWeight: 600,
              color: 'var(--c-text)',
              marginBottom: 8,
            }}
          >
            Pas encore connecté
          </div>
          <p
            style={{
              fontSize: 14,
              color: 'var(--c-text-muted)',
              lineHeight: 1.55,
              marginBottom: 12,
            }}
          >
            Créez votre compte avec un simple lien e-mail pour suivre votre paroisse, recevoir les
            notifications et confier vos intentions de prière.
          </p>
          <Link href="/login" className="btn btn-primary btn-block">
            Se connecter avec un lien magique
          </Link>
        </div>
      )}

      <div
        style={{
          padding: 14,
          borderRadius: 'var(--r-4)',
          background: 'var(--c-surface)',
          border: '1px solid var(--c-border)',
          fontSize: 13,
          color: 'var(--c-text-muted)',
        }}
      >
        Application développée par la Paroisse de Nîmes Sud-Ouest pour les paroissiens des 5
        paroisses (Bethléem, Notre-Dame des Enfants, Caissargues, Saint-Pierre, Saint-Césaire).
      </div>
    </div>
  )
}
