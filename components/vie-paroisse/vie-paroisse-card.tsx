import type { VieParoisseItem } from '../../lib/vie-paroisse/get-vie-paroisse'

// ─── type config ────────────────────────────────────────────────────────────

type TypeKey = VieParoisseItem['type']

interface TypeConfig {
  label: string
  circleBg: string
  circleColor: string
  iconPath: React.ReactNode
}

const TYPE_CONFIG: Record<TypeKey, TypeConfig> = {
  mariage: {
    label: 'Mariage',
    circleBg: 'var(--c-rose-soft)',
    circleColor: 'var(--c-rouge)',
    iconPath: <path d="M12 20s-7-4.5-7-10a4 4 0 0 1 7-2.5A4 4 0 0 1 19 10c0 5.5-7 10-7 10z" />,
  },
  bapteme: {
    label: 'Baptême',
    circleBg: 'var(--c-bleu-soft)',
    circleColor: 'var(--c-bleu)',
    iconPath: <path d="M12 3s6 7 6 11a6 6 0 0 1-12 0c0-4 6-11 6-11z" />,
  },
  deces: {
    label: 'Décès',
    circleBg: 'var(--c-neutral-100)',
    circleColor: 'var(--c-text-secondary)',
    iconPath: <path d="M12 2v20M5 9h14" />,
  },
}

const FALLBACK_CONFIG: TypeConfig = {
  label: 'Événement',
  circleBg: 'var(--c-neutral-100)',
  circleColor: 'var(--c-text-secondary)',
  iconPath: <path d="M12 2v20M5 9h14" />,
}

// ─── helpers ─────────────────────────────────────────────────────────────────

function formatMetaDate(dateStr: string): string {
  const d = new Date(dateStr)
  if (isNaN(d.getTime())) return dateStr
  return d.toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' })
}

function paroisseAbrev(nom: string): string {
  const map: Record<string, string> = {
    'Notre-Dame des Enfants': 'NDE',
    Bethléem: 'Bethléem',
    Caissargues: 'Caissargues',
    'Saint-Pierre': 'St-Pierre',
    'Saint-Césaire': 'St-Césaire',
  }
  return map[nom] ?? nom
}

// ─── icon svg ────────────────────────────────────────────────────────────────

function TypeIcon({
  paths,
  color,
  size = 20,
}: {
  paths: React.ReactNode
  color: string
  size?: number
}) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke={color}
      strokeWidth={1.6}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {paths}
    </svg>
  )
}

// ─── component ───────────────────────────────────────────────────────────────

interface VieParoisseCardProps {
  item: VieParoisseItem
  /** Nom already computed (privacy applied) */
  displayName: string
  showParoisse?: boolean
}

export function VieParoisseCard({ item, displayName, showParoisse = false }: VieParoisseCardProps) {
  const cfg = TYPE_CONFIG[item.type] ?? FALLBACK_CONFIG // eslint-disable-line @typescript-eslint/no-unnecessary-condition

  const metaDate = formatMetaDate(item.dateEvenement)
  const paroisseSuffix =
    showParoisse && item.paroisse.nom ? ` · ${paroisseAbrev(item.paroisse.nom)}` : ''
  const meta = `${metaDate}${paroisseSuffix}`

  return (
    <div
      className="card"
      style={{
        display: 'flex',
        gap: 12,
        padding: 14,
        marginBottom: 8,
        alignItems: 'center',
      }}
    >
      {/* Circle icon */}
      <div
        style={{
          width: 42,
          height: 42,
          borderRadius: '50%',
          background: cfg.circleBg,
          color: cfg.circleColor,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          flexShrink: 0,
        }}
        aria-hidden="true"
      >
        <TypeIcon paths={cfg.iconPath} color={cfg.circleColor} size={20} />
      </div>

      {/* Text */}
      <div style={{ flex: 1, minWidth: 0 }}>
        {/* Micro type tag */}
        <div
          style={{
            fontSize: 10,
            fontWeight: 600,
            letterSpacing: '0.06em',
            textTransform: 'uppercase' as const,
            color: cfg.circleColor,
          }}
          aria-hidden="true"
        >
          {cfg.label}
        </div>
        {/* Name — Playfair */}
        <div
          style={{
            fontFamily: 'var(--ff-display)',
            fontSize: 16,
            fontWeight: 500,
            marginTop: 2,
            lineHeight: 1.2,
            overflow: 'hidden',
            textOverflow: 'ellipsis',
            whiteSpace: 'nowrap' as const,
          }}
        >
          {displayName || <span aria-label="Nom confidentiel">—</span>}
        </div>
        {/* Meta */}
        <div style={{ fontSize: 12, color: 'var(--c-text-muted)', marginTop: 1 }}>{meta}</div>
      </div>
    </div>
  )
}
