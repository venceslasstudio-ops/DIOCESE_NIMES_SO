import { ArrowRight, Lock, QrCode } from 'lucide-react'
import { Display } from '@/components/ui/display'
import { Field } from '@/components/ui/field'
import { Logo } from '@/components/shell/logo'

export const dynamic = 'force-dynamic'

export default function LoginPage() {
  return (
    <main
      className="contrib-scroll"
      style={{ paddingBottom: 24, position: 'relative', minHeight: '100vh' }}
    >
      <div style={{ padding: '40px 22px 22px' }}>
        <Logo size={56} />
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
        <Field label="Adresse e-mail" hint="Celle de votre paroisse">
          <input
            className="input"
            defaultValue="olivier.martin@nimes-sud.catholique.fr"
            type="email"
            autoComplete="email"
          />
        </Field>

        <button className="btn btn-primary btn-block" style={{ marginTop: 8 }}>
          Recevoir un lien magique <ArrowRight size={14} />
        </button>

        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 10,
            margin: '20px 0 10px',
            color: 'var(--c-text-mute2)',
            fontSize: 11,
          }}
        >
          <div style={{ flex: 1, height: 1, background: 'var(--c-border)' }} />
          ou
          <div style={{ flex: 1, height: 1, background: 'var(--c-border)' }} />
        </div>

        <button className="btn btn-secondary btn-block" style={{ marginBottom: 8 }}>
          <QrCode size={15} /> Scanner mon QR d&apos;invitation
        </button>
        <button
          className="btn btn-ghost btn-block"
          style={{
            height: 40,
            textTransform: 'none',
            letterSpacing: 0,
            fontSize: 12,
            fontWeight: 500,
          }}
        >
          J&apos;ai un mot de passe historique →
        </button>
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
            <Lock size={13} />
          </div>
          <div>
            <div style={{ fontSize: 11.5, fontWeight: 600, marginBottom: 2 }}>
              Connexion sans mot de passe
            </div>
            <div style={{ fontSize: 10.5, color: 'var(--c-secondary)', lineHeight: 1.45 }}>
              Vous recevrez un lien à usage unique valable 15 min. Aucun mot de passe à retenir.
            </div>
          </div>
        </div>
      </div>

      <div
        style={{
          textAlign: 'center',
          fontSize: 10,
          color: 'var(--c-text-mute2)',
          padding: '24px 22px 16px',
        }}
      >
        admin.nimes-sud.catholique.fr · v1.0 · <a style={{ color: 'var(--c-text-muted)' }}>Aide</a>
      </div>
    </main>
  )
}
