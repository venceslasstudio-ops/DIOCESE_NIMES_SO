import Link from 'next/link'
import type { Utilisateur } from '../../payload-types'
import { UserAvatar } from '../user/user-avatar'

interface EapPreviewProps {
  membres: Utilisateur[]
  paroisseSlug: string
}

export function EapPreview({ membres, paroisseSlug }: EapPreviewProps) {
  if (membres.length === 0) return null

  return (
    <section aria-labelledby="eap-heading">
      <h2 id="eap-heading" className="font-display text-xl font-semibold md:text-2xl">
        Curé et équipe
      </h2>

      <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {membres.map((membre) => (
          <div
            key={membre.id}
            className="bg-card border-border flex items-center gap-3 rounded-xl border p-4"
          >
            <UserAvatar
              user={{
                nom: membre.nom,
                photoUrl: membre.photoUrl,
                photoSaintSlug: membre.photoSaintSlug,
              }}
              size="lg"
            />
            <div className="min-w-0">
              <p className="truncate font-medium">{membre.nom}</p>
              <p className="text-muted-foreground text-sm capitalize">
                {membre.role === 'pretre' ? 'Prêtre' : membre.role}
              </p>
            </div>
          </div>
        ))}
      </div>

      {membres.length > 3 ? (
        <div className="mt-4">
          <Link
            href={`/equipe?paroisse=${paroisseSlug}`}
            className="text-primary inline-flex items-center text-sm font-medium underline-offset-2 hover:underline"
          >
            Voir toute l&apos;équipe →
          </Link>
        </div>
      ) : null}
    </section>
  )
}
