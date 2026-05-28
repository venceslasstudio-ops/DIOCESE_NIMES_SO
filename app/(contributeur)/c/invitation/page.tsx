import Link from 'next/link'

import { CFrame, Display, StatusBar, StickyBar } from '@/components/contributeur/primitives'
import { I } from '@/components/contributeur/icons'

export const dynamic = 'force-dynamic'

export const metadata = {
  title: 'Invitation reçue',
}

export default function InvitationPage() {
  return (
    <CFrame>
      <StatusBar />
      <div className="c-scroll">
        <div style={{ padding: '14px 14px 0', display: 'flex', alignItems: 'center' }}>
          <Link
            href="/c/connexion"
            aria-label="Fermer"
            style={{
              width: 36,
              height: 36,
              borderRadius: 12,
              background: 'var(--c-surface)',
              border: '1px solid var(--c-border)',
              display: 'grid',
              placeItems: 'center',
              color: 'var(--c-primary)',
              textDecoration: 'none',
            }}
          >
            <I.close size={18} />
          </Link>
        </div>

        <div style={{ padding: '20px 22px 8px', textAlign: 'center' }}>
          <div
            style={{
              width: 76,
              height: 76,
              borderRadius: 999,
              margin: '0 auto 16px',
              background: 'var(--c-sage-soft)',
              color: 'var(--c-primary)',
              display: 'grid',
              placeItems: 'center',
            }}
          >
            <I.verified size={36} />
          </div>
          <div className="micro" style={{ color: 'var(--c-text-muted)', marginBottom: 6 }}>
            Invitation reçue
          </div>
          <Display size={26}>
            Bienvenue à <span className="display-italic">Notre-Dame des Enfants</span>
          </Display>
          <p className="body-sm" style={{ marginTop: 8 }}>
            <strong style={{ color: 'var(--c-text)' }}>P. Marc Dubois</strong> vous invite à
            rejoindre l&apos;équipe paroissiale comme{' '}
            <strong style={{ color: 'var(--c-text)' }}>Contributrice</strong>.
          </p>
        </div>

        <div style={{ padding: '12px 16px 6px' }}>
          <div className="surface" style={{ padding: 16 }}>
            <div className="micro" style={{ color: 'var(--c-text-muted)', marginBottom: 12 }}>
              Votre mission
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {[
                {
                  i: <I.mega size={15} />,
                  t: 'Publier des annonces paroissiales',
                  s: 'Validation par un prêtre avant diffusion',
                },
                {
                  i: <I.calendar size={15} />,
                  t: 'Créer des événements',
                  s: 'Messes, kermesses, retraites…',
                },
                {
                  i: <I.handHeart size={15} />,
                  t: 'Gérer les missions de bénévolat',
                  s: 'Recruter et coordonner les volontaires',
                },
              ].map((x, i) => (
                <div key={i} style={{ display: 'flex', gap: 11, alignItems: 'flex-start' }}>
                  <div
                    style={{
                      width: 28,
                      height: 28,
                      borderRadius: 8,
                      background: 'var(--c-sage-soft)',
                      color: 'var(--c-primary)',
                      display: 'grid',
                      placeItems: 'center',
                      flexShrink: 0,
                    }}
                  >
                    {x.i}
                  </div>
                  <div>
                    <div style={{ fontSize: 12.5, fontWeight: 600 }}>{x.t}</div>
                    <div style={{ fontSize: 10.5, color: 'var(--c-text-muted)', marginTop: 2 }}>
                      {x.s}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div style={{ padding: '12px 16px 0' }}>
          <div
            className="surface-cream"
            style={{ padding: 14, display: 'flex', gap: 10, alignItems: 'flex-start' }}
          >
            <I.shield size={16} color="var(--c-primary)" />
            <div style={{ flex: 1 }}>
              <div style={{ fontSize: 11.5, fontWeight: 600, marginBottom: 4 }}>
                Ce que ça implique
              </div>
              <div style={{ fontSize: 10.5, color: 'var(--c-text-muted)', lineHeight: 1.45 }}>
                Vous acceptez la charte du contributeur, le respect du secret pastoral et
                l&apos;usage du vouvoiement avec les paroissiens.{' '}
                <Link
                  href="/legal/charte-contributeur"
                  style={{ color: 'var(--c-primary)', textDecoration: 'underline' }}
                >
                  Lire la charte
                </Link>
              </div>
            </div>
          </div>
        </div>
      </div>
      <StickyBar
        left={
          <Link href="/c/connexion" className="btn btn-secondary" style={{ flex: 1 }}>
            Refuser
          </Link>
        }
        right={
          <Link href="/c?role=contributeur" className="btn btn-primary" style={{ flex: 1.4 }}>
            Accepter et continuer
          </Link>
        }
      />
    </CFrame>
  )
}
