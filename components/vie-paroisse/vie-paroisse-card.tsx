import Image from 'next/image'

import { formatDateRelative } from '../../lib/vie-paroisse/format-date'
import { formatTitreVieParoisse } from '../../lib/vie-paroisse/format-titre'
import type { VieParoisseItem } from '../../lib/vie-paroisse/get-vie-paroisse'

const TYPE_ICONS: Record<VieParoisseItem['type'], { emoji: string; label: string }> = {
  deces: { emoji: '🕊️', label: 'Décès' },
  mariage: { emoji: '💍', label: 'Mariage' },
  bapteme: { emoji: '🕯️', label: 'Baptême' },
}

const FALLBACK_ICON = { emoji: '✝️', label: 'Événement' }

const HEX_COLOR_RE = /^#[0-9a-fA-F]{6}$/

function sanitizeCouleur(couleur: string | null | undefined): string | null {
  if (!couleur || !HEX_COLOR_RE.test(couleur)) return null
  return couleur
}

interface VieParoisseCardProps {
  item: VieParoisseItem
  showParoisse?: boolean
}

export function VieParoisseCard({ item, showParoisse = false }: VieParoisseCardProps) {
  const icon = TYPE_ICONS[item.type] ?? FALLBACK_ICON // eslint-disable-line @typescript-eslint/no-unnecessary-condition
  const titre = formatTitreVieParoisse(item)
  const dateAffichee = formatDateRelative(item.dateEvenement)

  const photo = item.photo !== null && item.consentementPhoto === true ? item.photo : null

  const paroisse = showParoisse ? item.paroisse : null

  return (
    <li className="flex items-start gap-3 py-3 focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-[var(--color-primary)]">
      {photo?.url ? (
        <div className="relative h-12 w-12 shrink-0 overflow-hidden rounded-full">
          <Image
            src={photo.url}
            alt={photo.alt || icon.label}
            fill
            sizes="48px"
            className="object-cover"
            loading="lazy"
          />
        </div>
      ) : (
        <div
          className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-[var(--color-surface-secondary)] text-xl"
          aria-hidden="true"
        >
          <span aria-hidden="true">{icon.emoji}</span>
        </div>
      )}
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-medium text-[var(--color-text-primary)]">
          <span aria-hidden="true">{icon.emoji}</span>
          <span className="sr-only">{icon.label} —</span> {titre}
        </p>
        <p className="mt-0.5 text-xs text-[var(--color-text-primary)]/60">
          {dateAffichee}
          {paroisse
            ? (() => {
                const couleur = sanitizeCouleur(paroisse.couleur)
                return (
                  <span
                    className="ml-2 inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium"
                    style={couleur ? { backgroundColor: `${couleur}22`, color: couleur } : {}}
                  >
                    {paroisse.nom}
                  </span>
                )
              })()
            : null}
        </p>
      </div>
    </li>
  )
}
