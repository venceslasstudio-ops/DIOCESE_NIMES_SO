import Image from 'next/image'
import Link from 'next/link'

import { UserAvatar } from '@/components/user/user-avatar'
import type { PublicProfileUser } from '@/lib/equipe/get-by-slug'

interface EapHeroProps {
  user: PublicProfileUser
}

function ParoissePill({ paroisse }: { paroisse: { id: number; slug: string; nom: string } }) {
  return (
    <Link
      href={`/paroisses/${paroisse.slug}`}
      className="inline-flex items-center rounded-full bg-[var(--color-surface)] px-3 py-1 text-sm font-medium text-[var(--color-text-primary)] ring-1 ring-[var(--color-border)]/40 hover:bg-[var(--color-border)]/20 focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)]"
      aria-label={`Voir la paroisse ${paroisse.nom}`}
    >
      {paroisse.nom}
    </Link>
  )
}

export function EapHero({ user }: EapHeroProps) {
  const paroisses =
    user.paroissesAffichagePublic && user.paroissesAffichagePublic.length > 0
      ? user.paroissesAffichagePublic
      : user.paroissesContrib && user.paroissesContrib.length > 0
        ? user.paroissesContrib
        : user.paroisse
          ? [user.paroisse]
          : []

  const displayDate = user.dateOrdination ? new Date(user.dateOrdination).getFullYear() : null

  const categorieLabel: Record<string, string> = {
    pretre: 'Prêtre',
    diacre: 'Diacre',
    religieux: 'Religieux',
    eap: 'Équipe Animation Pastorale',
    laic: 'Laïc engagé',
  }

  return (
    <section
      aria-labelledby="profil-nom"
      className="flex flex-col gap-6 md:flex-row md:items-start md:gap-10"
    >
      {/* Avatar */}
      <div className="shrink-0">
        <div className="block md:hidden">
          <UserAvatar user={user} size="xl" />
        </div>
        <div className="hidden md:block">
          <div className="relative h-[160px] w-[160px] overflow-hidden rounded-full">
            {user.photoUrl ? (
              <Image
                src={user.photoUrl}
                alt={`Photo de ${user.nom}`}
                fill
                className="object-cover"
                priority
                sizes="160px"
                unoptimized
              />
            ) : user.photoSaintSlug ? (
              <Image
                src={`/avatars/saints/${user.photoSaintSlug}.png`}
                alt={`Avatar de ${user.photoSaintSlug}`}
                fill
                className="object-cover"
                priority
                sizes="160px"
                unoptimized
              />
            ) : (
              <UserAvatar user={user} size="xl" />
            )}
          </div>
        </div>
      </div>

      {/* Identité */}
      <div className="flex-1 space-y-3">
        <h1
          id="profil-nom"
          className="font-display text-3xl font-semibold text-[var(--color-text-primary)] md:text-4xl"
        >
          {user.nom}
        </h1>

        {user.jobTitle ? (
          <p className="text-lg text-[var(--color-text-primary)]/70 italic">{user.jobTitle}</p>
        ) : null}

        {user.categoriePastorale && categorieLabel[user.categoriePastorale] ? (
          <span className="inline-block rounded-md bg-[var(--color-primary)]/10 px-2 py-1 text-sm font-medium text-[var(--color-primary)]">
            {categorieLabel[user.categoriePastorale]}
          </span>
        ) : null}

        {paroisses.length > 0 ? (
          <div className="flex flex-wrap gap-2 pt-1">
            {paroisses.map((p) => (
              <ParoissePill key={p.id} paroisse={p} />
            ))}
          </div>
        ) : null}

        {displayDate ? (
          <p className="text-sm text-[var(--color-text-primary)]/50">
            {user.categoriePastorale === 'pretre'
              ? `Ordonné prêtre en ${String(displayDate)}`
              : user.categoriePastorale === 'diacre'
                ? `Ordonné diacre en ${String(displayDate)}`
                : `Membre depuis ${String(displayDate)}`}
          </p>
        ) : null}
      </div>
    </section>
  )
}
