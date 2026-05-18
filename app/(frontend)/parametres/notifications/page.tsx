import { getCurrentUser } from '@/lib/auth/getCurrentUser'
import { getPayload } from 'payload'
import config from '@payload-config'
import { NotifPrefsForm } from './notif-prefs-form'

export const dynamic = 'force-dynamic'

export const metadata = {
  title: 'Notifications — Paramètres',
}

export default async function NotificationsPreferencesPage() {
  const user = await getCurrentUser()

  if (!user) {
    return (
      <div style={{ padding: '0 16px 90px' }}>
        <h1 className="sr-only">Préférences de notifications</h1>
        <div
          style={{
            display: 'flex',
            alignItems: 'baseline',
            padding: '20px 0 8px',
          }}
        >
          <span
            style={{
              fontSize: 11,
              fontWeight: 600,
              textTransform: 'uppercase',
              letterSpacing: '0.08em',
              color: 'var(--c-text-muted)',
            }}
          >
            Connexion requise
          </span>
        </div>
        <div className="card" style={{ padding: 16, borderRadius: 'var(--r-3)' }}>
          <p style={{ fontSize: 13.5, color: 'var(--c-text-muted)', marginBottom: 12 }}>
            Connectez-vous pour accéder à vos préférences de notification.
          </p>
          <a
            href="/connexion"
            style={{
              display: 'inline-block',
              padding: '10px 20px',
              borderRadius: 'var(--r-pill)',
              background: 'var(--c-secondary)',
              color: '#fff',
              fontSize: 13,
              fontWeight: 600,
              textDecoration: 'none',
            }}
          >
            Se connecter
          </a>
        </div>
      </div>
    )
  }

  const payload = await getPayload({ config })
  const { docs: paroisses } = await payload.find({
    collection: 'paroisses',
    limit: 50,
    sort: 'ordreAffichage',
    overrideAccess: false,
  })

  const initialPrefs = (user.notifPrefs ?? null) as unknown

  return (
    <div style={{ padding: '0 16px 90px' }}>
      <h1 className="sr-only">Préférences de notifications</h1>
      <NotifPrefsForm initialPrefs={initialPrefs} paroisses={paroisses} />
    </div>
  )
}
