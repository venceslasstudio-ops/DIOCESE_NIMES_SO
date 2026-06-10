import { notFound } from 'next/navigation'

import {
  AnimatedNumber,
  BlurText,
  FadeGroup,
  FadeIn,
  FadeItem,
  SpotlightCard,
} from '@/components/effects'

export const dynamic = 'force-dynamic'

/**
 * Playground dev-only des composants d'effets (components/effects/).
 * Sert de page de contrôle visuel pour la refonte — 404 en production.
 * (Garde DANS le composant : au niveau module, notFound() casse le
 * "Collecting page data" de next build.)
 */
export default function EffetsPlaygroundPage() {
  if (process.env.NODE_ENV !== 'development') {
    notFound()
  }
  return (
    <div className="mx-auto flex max-w-2xl flex-col gap-12 px-5 py-12">
      <section>
        <p className="mb-2 text-[10.5px] font-semibold tracking-[0.12em] text-[var(--c-text-muted)] uppercase">
          BlurText
        </p>
        <BlurText
          as="h1"
          text="La paix soit avec vous"
          className="font-display text-[40px] leading-[1.1] font-medium tracking-[-0.02em] text-[var(--c-text)]"
        />
      </section>

      <section>
        <p className="mb-3 text-[10.5px] font-semibold tracking-[0.12em] text-[var(--c-text-muted)] uppercase">
          FadeGroup / FadeItem (stagger au scroll)
        </p>
        <FadeGroup className="flex flex-col gap-3">
          {['Première carte', 'Deuxième carte', 'Troisième carte'].map((title) => (
            <FadeItem key={title}>
              <div className="rounded-[14px] border border-[var(--c-border)] bg-[var(--c-surface)] p-4">
                <h3 className="font-display text-lg font-medium">{title}</h3>
                <p className="text-sm text-[var(--c-text-muted)]">
                  Entre avec 60 ms de décalage sur ses voisines.
                </p>
              </div>
            </FadeItem>
          ))}
        </FadeGroup>
      </section>

      <section>
        <p className="mb-3 text-[10.5px] font-semibold tracking-[0.12em] text-[var(--c-text-muted)] uppercase">
          SpotlightCard (halo sage au pointeur)
        </p>
        <SpotlightCard className="rounded-[20px] border border-[var(--c-border)] bg-[var(--c-surface)] p-6">
          <h3 className="font-display text-xl font-medium">Groupe Espérance</h3>
          <p className="mt-1 text-sm text-[var(--c-text-muted)]">
            Survoler à la souris : un halo sage suit le pointeur. Inerte au tactile et en mouvement
            réduit.
          </p>
        </SpotlightCard>
      </section>

      <section>
        <p className="mb-3 text-[10.5px] font-semibold tracking-[0.12em] text-[var(--c-text-muted)] uppercase">
          AnimatedNumber
        </p>
        <FadeIn>
          <div className="flex items-baseline gap-2">
            <AnimatedNumber
              value={1284}
              className="font-display text-[44px] font-medium text-[var(--c-secondary)]"
            />
            <span className="text-sm text-[var(--c-text-muted)]">paroissiens inscrits</span>
          </div>
        </FadeIn>
      </section>
    </div>
  )
}
