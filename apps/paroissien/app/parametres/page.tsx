import type { Metadata } from 'next'
import { Wordmark } from '../../components/design-system/primitives'

export const dynamic = 'force-dynamic'

export const metadata: Metadata = {
  title: 'Paramètres — Nîmes Sud-Ouest',
  description: 'Préférences personnelles, notifications, confidentialité.',
}

export default function ParametresPage() {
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

      <div
        style={{
          margin: '16px',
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
          Connexion bientôt disponible
        </div>
        <p style={{ fontSize: 14, color: 'var(--c-text-muted)', lineHeight: 1.55 }}>
          La gestion du compte, des notifications et des préférences arrive dans la prochaine phase.
          En attendant, vous pouvez consulter toutes les pages publiques sans inscription.
        </p>
      </div>

      <div
        style={{
          margin: '0 16px 16px',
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
