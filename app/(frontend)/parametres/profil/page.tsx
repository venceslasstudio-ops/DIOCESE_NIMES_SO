import { redirect } from 'next/navigation'
import { unstable_cache } from 'next/cache'
import { getPayload } from 'payload'
import config from '@payload-config'

import { getCurrentUser } from '@/lib/auth/getCurrentUser'
import { ProfileForm } from './profile-form'
import { serializeProfile } from '@/lib/profile/serialize-profile'

const getParoisses = unstable_cache(
  async () => {
    const payload = await getPayload({ config })
    const { docs } = await payload.find({
      collection: 'paroisses',
      limit: 50,
      depth: 0,
      select: { id: true, slug: true, nom: true, couleur: true },
    })
    return docs as unknown as { id: number; slug: string; nom: string; couleur: string | null }[]
  },
  ['paroisses-select-all'],
  { revalidate: 3600, tags: ['paroisses'] },
)

export default async function ProfilPage() {
  const user = await getCurrentUser()
  if (!user) {
    redirect('/connexion?next=/parametres/profil')
  }

  const paroisses = await getParoisses()

  return (
    <main className="mx-auto max-w-2xl px-4 py-8 md:py-12">
      <h1
        id="profil-heading"
        className="font-display mb-1 text-3xl font-semibold text-[var(--color-text-primary)]"
      >
        Mon profil
      </h1>
      <p className="mb-8 text-sm text-[var(--color-text-primary)]/60">
        Ces informations sont visibles dans le respect de tes préférences de confidentialité
      </p>

      <ProfileForm initialProfile={serializeProfile(user)} paroisses={paroisses} />
    </main>
  )
}
