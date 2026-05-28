import type { Metadata } from 'next'
import Link from 'next/link'
import { redirect } from 'next/navigation'

import { getCurrentUser } from '@/lib/auth/get-current-user'
import { Wordmark } from '@/components/design-system/primitives'

import { LoginForm } from './login-form'

export const dynamic = 'force-dynamic'

export const metadata: Metadata = {
  title: 'Connexion — Nîmes Sud-Ouest',
  description: 'Connectez-vous à votre espace paroissien avec un lien magique. Sans mot de passe.',
}

export default async function LoginPage() {
  const user = await getCurrentUser()
  if (user) {
    redirect('/parametres')
  }

  return (
    <div className="par-page" style={{ paddingBottom: 24 }}>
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
          Connexion
        </span>
      </div>

      <h1 className="par-section-title" style={{ marginTop: 16, fontSize: 26, lineHeight: 1.1 }}>
        Bienvenue dans
        <br />
        <span style={{ fontStyle: 'italic', fontWeight: 500 }}>votre communauté.</span>
      </h1>

      <p
        style={{
          padding: '0 0 18px',
          fontSize: 14,
          color: 'var(--c-text-muted)',
          lineHeight: 1.55,
        }}
      >
        Connectez-vous pour suivre les annonces de votre paroisse, recevoir les notifications et
        confier vos intentions de prière. Aucun mot de passe à retenir : vous recevrez un lien à
        usage unique par e-mail.
      </p>

      <div
        style={{
          padding: 18,
          background: 'var(--c-surface)',
          border: '1px solid var(--c-border)',
          borderRadius: 'var(--r-4)',
        }}
      >
        <LoginForm />
      </div>

      <div
        style={{
          marginTop: 14,
          padding: 14,
          background: 'var(--c-neutral-50)',
          border: '1px solid var(--c-border)',
          borderRadius: 'var(--r-4)',
        }}
      >
        <div
          style={{
            fontSize: 12,
            fontWeight: 600,
            color: 'var(--c-text-secondary)',
            marginBottom: 4,
          }}
        >
          Connexion sans mot de passe
        </div>
        <div style={{ fontSize: 12, color: 'var(--c-text-muted)', lineHeight: 1.5 }}>
          Vous recevrez un lien valable 15&nbsp;min. Aucune donnée de carte, aucun mot de passe à
          retenir.
        </div>
      </div>

      <div
        style={{
          marginTop: 18,
          textAlign: 'center',
          fontSize: 12,
          color: 'var(--c-text-muted)',
        }}
      >
        Pas envie de créer un compte ?{' '}
        <Link href="/" style={{ color: 'var(--c-primary)' }}>
          Continuer sans connexion
        </Link>
      </div>
    </div>
  )
}
