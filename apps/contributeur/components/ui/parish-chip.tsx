import { PARISHES, type ParishSlug } from '@/lib/constants/parishes'

type ParishChipProps = {
  slug: ParishSlug
  small?: boolean
  short?: boolean
}

export function ParishChip({ slug, small = false, short = false }: ParishChipProps) {
  const p = PARISHES[slug]
  const label = short ? p.nomCourt : p.nom
  return (
    <span
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: 5,
        padding: small ? '1px 7px' : '2px 9px',
        borderRadius: 9999,
        background: `color-mix(in srgb, ${p.couleur} 12%, transparent)`,
        color: p.couleur,
        fontSize: small ? 9.5 : 10.5,
        fontWeight: 600,
        whiteSpace: 'nowrap',
      }}
    >
      <span
        style={{
          width: small ? 5 : 6,
          height: small ? 5 : 6,
          borderRadius: 999,
          background: p.couleur,
        }}
      />
      {label}
    </span>
  )
}
