import type { Metadata } from 'next'
import Image from 'next/image'
import Link from 'next/link'

import { ChevRight } from '@/components/design-system/primitives'
import { FadeGroup, FadeIn, FadeItem, SpotlightCard } from '@/components/effects'
import { ILLUSTRATIONS, type IllustrationKey } from '@/lib/images/catalog'
import { PAROISSE_HEX } from '@/lib/paroisses/colors'
import { getAllParoisses } from '@/lib/payload/getParoisses'
import { buildPageMetadata } from '@/lib/seo/build-page-metadata'

export const dynamic = 'force-dynamic'

export const revalidate = 1800

export function generateMetadata(): Metadata {
  return buildPageMetadata({
    title: 'Nos cinq paroisses — Nîmes Sud-Ouest',
    description:
      'Bethléem, Notre-Dame des Enfants, Caissargues, Saint-Pierre et Saint-Césaire : horaires, contacts et vie de chaque paroisse.',
    canonical: '/paroisses',
  })
}

/** Illustration de secours par paroisse quand le CMS n'a pas de photo de couverture. */
const FALLBACK_ILLUSTRATION: Record<string, IllustrationKey> = {
  bethleem: 'nefRomane',
  'notre-dame-des-enfants': 'vitrail',
  caissargues: 'lavandeValensole',
  'saint-pierre': 'maisonCarree',
  'saint-cesaire': 'oliviersVanGogh',
}

export default async function ParoissesIndexPage() {
  const paroisses = await getAllParoisses().catch(() => [])

  return (
    <div style={{ paddingBottom: 90, maxWidth: 960, marginInline: 'auto' }}>
      {/* ── En-tête ── */}
      <FadeIn className="px-4 pt-3 pb-1">
        <p className="micro m-0 mb-1.5">Ensemble paroissial</p>
        <h1 className="font-display m-0 text-[clamp(28px,7vw,36px)] leading-none font-medium tracking-[-0.025em] [text-wrap:balance] text-[var(--c-text)]">
          Nos cinq paroisses
        </h1>
        <p className="mt-2.5 mb-0 max-w-[50ch] text-[14px] leading-normal text-[var(--c-text-muted)]">
          Cinq clochers, une même communauté au sud-ouest de Nîmes. Retrouvez les horaires, les
          contacts et la vie de chaque paroisse.
        </p>
      </FadeIn>

      {/* ── Cartes paroisses ── */}
      {paroisses.length === 0 ? (
        <div className="px-4 py-10 text-center">
          <p className="font-display m-0 text-[20px] font-medium text-[var(--c-text)] italic">
            Les paroisses arrivent bientôt
          </p>
          <p className="mt-2 mb-0 text-[13.5px] text-[var(--c-text-muted)]">
            Cette page se remplit dès que les paroisses sont publiées.
          </p>
        </div>
      ) : (
        <FadeGroup className="grid grid-cols-1 gap-3 px-4 pt-4 md:grid-cols-2">
          {paroisses.map((paroisse) => {
            const fallbackKey = FALLBACK_ILLUSTRATION[paroisse.slug] ?? 'nefRomane'
            const fallback = ILLUSTRATIONS[fallbackKey]
            // photoCouvUrl peut être '' (champ texte CMS vide) → fallback explicite
            const photo =
              paroisse.photoCouvUrl && paroisse.photoCouvUrl.length > 0
                ? paroisse.photoCouvUrl
                : fallback.src
            const couleur = PAROISSE_HEX[paroisse.slug] ?? 'var(--c-secondary)'
            return (
              <FadeItem key={paroisse.id}>
                <SpotlightCard className="rounded-[20px] border border-[var(--c-border)] bg-[var(--c-surface)]">
                  <Link
                    href={`/paroisses/${paroisse.slug}`}
                    className="block no-underline"
                    style={{ color: 'inherit' }}
                  >
                    <div className="relative h-[140px] overflow-hidden rounded-t-[19px]">
                      <Image
                        src={photo}
                        alt=""
                        fill
                        sizes="(max-width: 768px) 100vw, 640px"
                        style={{ objectFit: 'cover' }}
                        aria-hidden="true"
                      />
                      <div
                        aria-hidden="true"
                        className="absolute inset-0"
                        style={{
                          background:
                            'linear-gradient(to top, rgba(20,26,22,0.55) 0%, transparent 55%)',
                        }}
                      />
                      <div className="absolute bottom-3 left-4 flex items-center gap-2">
                        <span
                          aria-hidden="true"
                          className="h-2 w-2 rounded-full"
                          style={{ background: couleur }}
                        />
                        <span className="font-display text-[20px] font-medium tracking-[-0.01em] text-white">
                          {paroisse.nomCourt ?? paroisse.nom}
                        </span>
                      </div>
                    </div>
                    <div className="flex items-center gap-3 px-4 py-3">
                      <div className="min-w-0 flex-1">
                        {paroisse.adresse ? (
                          <p className="m-0 truncate text-[13px] text-[var(--c-text-muted)]">
                            {paroisse.adresse}
                          </p>
                        ) : (
                          <p className="m-0 text-[13px] text-[var(--c-text-muted)]">
                            Horaires et contacts
                          </p>
                        )}
                      </div>
                      {/* Tuile chevron teintée à la couleur de la paroisse —
                          remonte l'identité territoriale dans le corps de carte
                          (cohérent avec le maillage de la fiche détail). */}
                      <span
                        aria-hidden="true"
                        className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full"
                        style={{
                          background: `color-mix(in srgb, ${couleur} 12%, transparent)`,
                          color: couleur,
                        }}
                      >
                        <ChevRight size={17} color="currentColor" />
                      </span>
                    </div>
                  </Link>
                </SpotlightCard>
              </FadeItem>
            )
          })}
        </FadeGroup>
      )}
    </div>
  )
}
