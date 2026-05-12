'use client'

import { useAppearance } from '@/components/appearance/appearance-provider'

interface LiturgicalPaletteSectionProps {
  liturgicalAvailable: boolean
}

export function LiturgicalPaletteSection({ liturgicalAvailable }: LiturgicalPaletteSectionProps) {
  const { prefs, updatePrefs } = useAppearance()

  if (!liturgicalAvailable) {
    return (
      <section aria-labelledby="liturgical-heading" className="mb-8">
        <h2
          id="liturgical-heading"
          className="mb-4 text-base font-semibold text-[var(--color-text-primary)]"
        >
          Palette liturgique
        </h2>
        <div className="rounded-xl border border-[var(--color-border)]/20 bg-[var(--color-surface)]/5 p-4">
          <p className="text-sm text-[var(--color-text-primary)]/60">
            Disponible bientôt — cette option adaptera les couleurs de l&apos;app au temps
            liturgique (Avent, Carême, Pâques, etc.)
          </p>
        </div>
      </section>
    )
  }

  return (
    <section aria-labelledby="liturgical-heading" className="mb-8">
      <h2
        id="liturgical-heading"
        className="mb-4 text-base font-semibold text-[var(--color-text-primary)]"
      >
        Palette liturgique
      </h2>

      {/* eslint-disable-next-line jsx-a11y/label-has-associated-control -- htmlFor + text content valide */}
      <label
        htmlFor="liturgical-toggle"
        className="flex cursor-pointer items-start gap-3 rounded-xl border border-[var(--color-border)]/20 p-4 transition-colors hover:border-[var(--color-border)]/40"
      >
        <div className="mt-0.5 shrink-0">
          <input
            id="liturgical-toggle"
            type="checkbox"
            checked={prefs.liturgicalPaletteOpt}
            onChange={(e) => {
              updatePrefs({ liturgicalPaletteOpt: e.target.checked })
            }}
            className="h-4 w-4 accent-[var(--color-primary)]"
            aria-describedby="liturgical-desc"
          />
        </div>
        <div>
          <p className="text-sm font-medium text-[var(--color-text-primary)]">
            Activer la palette saisonnière liturgique
          </p>
          <p id="liturgical-desc" className="mt-0.5 text-xs text-[var(--color-text-primary)]/60">
            Les couleurs de l&apos;app s&apos;adaptent au temps liturgique du jour : violet pour
            l&apos;Avent et le Carême, blanc/or pour Pâques et Noël, rouge à la Pentecôte, vert
            durant le Temps Ordinaire.
          </p>
        </div>
      </label>
    </section>
  )
}
