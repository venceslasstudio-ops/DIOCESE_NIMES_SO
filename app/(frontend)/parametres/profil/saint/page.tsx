import { redirect } from 'next/navigation'
import Link from 'next/link'
import { getCurrentUser } from '@/lib/auth/getCurrentUser'
import { SAINTS_CATALOG } from '@/lib/avatars/saints-catalog'
import { searchSaints } from '@/lib/avatars/search'
import { SaintFilters } from './saint-filters'
import { SaintGridClient } from './saint-grid-client'
import type { ParoisseSlug } from '@/lib/avatars/types'

export const dynamic = 'force-dynamic'

interface SaintPageProps {
  searchParams: Promise<Record<string, string | string[] | undefined>>
}

export default async function SaintPage({ searchParams }: SaintPageProps) {
  const user = await getCurrentUser()
  if (!user) {
    redirect('/connexion?next=/parametres/profil/saint')
  }

  const params = await searchParams
  const embed = params.embed === '1'
  const q = typeof params.q === 'string' ? params.q : ''
  const categorie = typeof params.categorie === 'string' ? params.categorie : undefined
  const paroisseFilter = params.paroisse === '1'

  const userParoisse =
    user.paroisse && typeof user.paroisse === 'object'
      ? (user.paroisse as { slug: string }).slug
      : null

  // Filtrage côté serveur
  let saints = [...SAINTS_CATALOG]

  if (categorie) {
    saints = saints.filter((s) => s.categorie === categorie)
  }

  if (paroisseFilter && userParoisse) {
    saints = saints.filter((s) => s.patronneParoisse.includes(userParoisse as ParoisseSlug))
  }

  if (q) {
    saints = searchSaints(q, saints)
  }

  return (
    <main className={`mx-auto max-w-4xl px-4 ${embed ? 'py-0' : 'py-6 md:py-10'}`}>
      {!embed ? (
        <>
          <Link
            href="/parametres/profil"
            className="mb-4 inline-flex items-center gap-1 text-sm text-[var(--color-text-primary)]/60 transition-colors hover:text-[var(--color-text-primary)]"
          >
            <svg
              className="h-4 w-4"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
              aria-hidden="true"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M15 19l-7-7 7-7"
              />
            </svg>
            Retour au profil
          </Link>
          <h1 className="font-display mb-1 text-2xl font-semibold text-[var(--color-text-primary)] md:text-3xl">
            Choisir un avatar saint
          </h1>
          <p className="mb-6 text-sm text-[var(--color-text-primary)]/60">
            Une présence inspirante pour votre profil. Tous nos avatars sont issus du domaine public
            ou de Wikimedia Commons.
          </p>
        </>
      ) : null}

      <SaintFilters userParoisseSlug={userParoisse as ParoisseSlug | null} embed={embed} />

      <SaintGridClient saints={saints} selectedSlug={user.photoSaintSlug ?? null} />
    </main>
  )
}
