import { getCurrentUser } from '@/lib/auth/getCurrentUser'
import { getPayload } from 'payload'
import config from '@payload-config'
import { NotifPrefsForm } from './notif-prefs-form'
import type { Paroisse } from '@/payload-types'

export const metadata = {
  title: 'Notifications — Paramètres',
}

export default async function NotificationsPreferencesPage() {
  const user = await getCurrentUser()

  if (!user) {
    return (
      <section className="mx-auto max-w-3xl px-4 py-8">
        <h1 className="mb-6 font-display text-2xl font-semibold text-[var(--color-text-primary)]">
          Préférences de notification
        </h1>
        <p className="text-[var(--color-text-primary)]/80">
          Connectez-vous pour accéder à vos paramètres.
        </p>
        <a
          href="/connexion"
          className="mt-4 inline-block rounded-lg bg-[var(--color-primary)] px-4 py-2 text-sm font-medium text-[var(--color-background)]"
        >
          Se connecter
        </a>
      </section>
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
    <section className="mx-auto max-w-3xl px-4 py-8">
      <h1 className="mb-6 font-display text-2xl font-semibold text-[var(--color-text-primary)]">
        Préférences de notification
      </h1>
      <NotifPrefsForm
        initialPrefs={initialPrefs}
        paroisses={paroisses as Paroisse[]}
      />
    </section>
  )
}
