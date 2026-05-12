import { filterPublicCustom } from '@/lib/profile/public-custom-fields'
import { formatCustomLabel } from '@/lib/profile/custom-field-labels'
import { sanitizeBioHtml } from '@/lib/profile/sanitize-bio'
import type { PublicProfileUser } from '@/lib/equipe/get-by-slug'

interface EapBioRendererProps {
  user: PublicProfileUser
}

export function EapBioRenderer({ user }: EapBioRendererProps) {
  const rawBio = user.bioPublique ?? user.bio ?? null
  const bioHtml = rawBio ? sanitizeBioHtml(rawBio) : null
  const publicCustom = filterPublicCustom(
    user.champsCustom as Record<string, string> | null | undefined,
  )
  const hasCustom = Object.keys(publicCustom).length > 0

  if (!bioHtml && !hasCustom) return null

  return (
    <section aria-labelledby="bio-heading" className="space-y-4">
      <h2 id="bio-heading" className="text-lg font-semibold text-[var(--color-text-primary)]">
        À propos
      </h2>

      {bioHtml ? (
        <div
          className="prose prose-sm max-w-none text-[var(--color-text-primary)]/80"
          dangerouslySetInnerHTML={{ __html: bioHtml }}
        />
      ) : null}

      {hasCustom ? (
        <dl className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {Object.entries(publicCustom).map(([key, value]) => (
            <div key={key}>
              <dt className="text-xs font-medium tracking-wide text-[var(--color-text-primary)]/50 uppercase">
                {formatCustomLabel(key)}
              </dt>
              <dd className="text-sm text-[var(--color-text-primary)]">
                {key === 'instagram' ? `@${value.replace(/^@/, '')}` : value}
              </dd>
            </div>
          ))}
        </dl>
      ) : null}
    </section>
  )
}
