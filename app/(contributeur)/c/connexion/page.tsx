import { redirect } from 'next/navigation'

import { SignIn } from '@clerk/nextjs'

import { CFrame, CLogo, Display } from '@/components/contributeur/primitives'
import { I } from '@/components/contributeur/icons'
import { getCurrentUser } from '@/lib/auth/getCurrentUser'

export const dynamic = 'force-dynamic'

export const metadata = {
  title: 'Connexion',
}

export default async function ConnexionPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string }>
}) {
  const params = await searchParams
  // Déjà connecté : pas de page de connexion, direction l'espace.
  const user = await getCurrentUser()
  if (user) redirect(params.next?.startsWith('/c') ? params.next : '/c')

  return (
    <CFrame>
      <div className="c-scroll" style={{ paddingBottom: 24 }}>
        <div style={{ padding: '40px 22px 22px' }}>
          <CLogo size={56} />
          <div style={{ height: 26 }} />
          <div className="micro" style={{ color: 'var(--c-primary)', marginBottom: 12 }}>
            Espace contributeur · Diocèse Nîmes Sud-Ouest
          </div>
          <Display size={32}>
            Bienvenue,
            <br />
            <span className="display-italic">prenez votre service.</span>
          </Display>
          <p className="body-md" style={{ marginTop: 14, color: 'var(--c-text-muted)' }}>
            Cet espace est réservé aux prêtres, bénévoles et secrétaires de l&apos;ensemble
            paroissial. Vos paroissiens, eux, utilisent l&apos;autre app.
          </p>
        </div>

        <div style={{ padding: '0 22px 14px' }}>
          <SignIn
            routing="hash"
            signUpUrl="/c/connexion#/sign-up"
            fallbackRedirectUrl={params.next?.startsWith('/c') ? params.next : '/c'}
            appearance={{
              elements: {
                rootBox: { width: '100%' },
                cardBox: { width: '100%', boxShadow: 'none' },
                card: { boxShadow: 'none', background: 'transparent', border: 'none', padding: 0 },
                header: { display: 'none' },
              },
            }}
          />
        </div>

        <div style={{ padding: '10px 22px 0' }}>
          <div className="surface-sage" style={{ padding: 12, display: 'flex', gap: 10 }}>
            <div
              style={{
                width: 28,
                height: 28,
                borderRadius: 999,
                background: 'var(--c-primary)',
                color: '#F4EFE7',
                display: 'grid',
                placeItems: 'center',
                flexShrink: 0,
              }}
            >
              <I.lock size={13} />
            </div>
            <div>
              <div style={{ fontSize: 13, fontWeight: 600, marginBottom: 2 }}>
                Connexion sans mot de passe
              </div>
              <div
                style={{
                  fontSize: 12,
                  color: 'var(--c-secondary)',
                  lineHeight: 1.45,
                }}
              >
                Vous recevrez un lien à usage unique valable 15 min. Aucun mot de passe à retenir.
              </div>
            </div>
          </div>
        </div>

        <div
          style={{
            marginTop: 28,
            textAlign: 'center',
            fontSize: 11,
            color: 'var(--c-text-mute2)',
          }}
        >
          admin.nimes-sud.catholique.fr · v1.0 ·{' '}
          <a style={{ color: 'var(--c-text-muted)' }} href="mailto:contact@nimes-sud.catholique.fr">
            Aide
          </a>
        </div>
      </div>
    </CFrame>
  )
}
