import { getCurrentUser } from '@/lib/auth/getCurrentUser'
import { getPayload } from 'payload'
import config from '@payload-config'
import { SettingsShell } from '@/components/parametres/settings-shell'
import { PublicSection } from './public-section'
import { PersoSection } from './perso-section'
import { HelpSection } from './help-section'
import type { CalendarToken } from '@/payload-types'

export const dynamic = 'force-dynamic'

export const metadata = {
  title: 'Calendriers — Paramètres',
  referrer: 'no-referrer-when-downgrade',
}

const PAROISSE_SLUGS = [
  'bethleem',
  'notre-dame-des-enfants',
  'caissargues',
  'saint-pierre',
  'saint-cesaire',
] as const

export default async function CalendriersPage() {
  const user = await getCurrentUser()

  const payload = await getPayload({ config })
  const { docs: paroisses } = await payload.find({
    collection: 'paroisses',
    where: { slug: { in: Array.from(PAROISSE_SLUGS) } },
    limit: 10,
    sort: 'ordreAffichage',
    overrideAccess: false,
  })

  let tokens: CalendarToken[] = []
  if (user) {
    const tokenRes = await payload.find({
      collection: 'calendar-tokens',
      where: {
        and: [{ user: { equals: user.id } }, { revoked: { equals: false } }],
      },
      sort: '-createdAt',
      limit: 10,
      overrideAccess: true,
    })
    tokens = tokenRes.docs
  }

  return (
    <SettingsShell
      title="Calendriers à exporter"
      subtitle="Ajoutez la paroisse à votre agenda iCloud / Google"
    >
      <section className="mb-10">
        <h2 className="font-display mb-4 text-xl font-semibold text-[var(--color-text-primary)]">
          Calendriers publics
        </h2>
        <PublicSection paroisses={paroisses} />
      </section>

      {user ? (
        <section className="mb-10">
          <h2 className="font-display mb-4 text-xl font-semibold text-[var(--color-text-primary)]">
            Mon calendrier personnel
          </h2>
          <PersoSection
            initialTokens={tokens}
            paroisses={paroisses}
            userParoisseSlug={
              user.paroisse && typeof user.paroisse === 'object' && 'slug' in user.paroisse
                ? user.paroisse.slug
                : undefined
            }
          />
        </section>
      ) : null}

      <section className="mb-10">
        <h2 className="font-display mb-4 text-xl font-semibold text-[var(--color-text-primary)]">
          Comment ajouter à mon agenda ?
        </h2>
        <HelpSection />
      </section>
    </SettingsShell>
  )
}
