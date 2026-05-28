export type ContentStatus =
  | 'draft'
  | 'pending'
  | 'published'
  | 'rejected'
  | 'scheduled'
  | 'archived'

const STATUS_MAP: Record<ContentStatus, { bg: string; fg: string; dot: string; label: string }> = {
  draft: {
    bg: 'var(--c-bg-2)',
    fg: 'var(--c-text-muted)',
    dot: 'var(--c-text-muted)',
    label: 'Brouillon',
  },
  pending: {
    bg: '#F4DDA8',
    fg: '#7A5A1A',
    dot: 'var(--c-tertiary-2)',
    label: 'À valider',
  },
  published: {
    bg: 'var(--c-sage-soft)',
    fg: 'var(--c-primary)',
    dot: 'var(--c-sage)',
    label: 'Publié',
  },
  rejected: {
    bg: 'var(--c-warning-bg)',
    fg: 'var(--c-warning)',
    dot: 'var(--c-warning)',
    label: 'Refusé',
  },
  scheduled: {
    bg: 'var(--c-or-soft)',
    fg: 'var(--c-or-deep)',
    dot: 'var(--c-or)',
    label: 'Programmé',
  },
  archived: {
    bg: 'var(--c-bg-2)',
    fg: 'var(--c-text-mute2)',
    dot: 'var(--c-text-mute2)',
    label: 'Archivé',
  },
}

export function StatusChip({ status }: { status: ContentStatus }) {
  const s = STATUS_MAP[status]
  return (
    <span
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: 5,
        padding: '2px 8px',
        borderRadius: 9999,
        background: s.bg,
        color: s.fg,
        fontSize: 10,
        fontWeight: 600,
        letterSpacing: 0.04,
        whiteSpace: 'nowrap',
      }}
    >
      <span
        style={{
          width: 6,
          height: 6,
          borderRadius: 999,
          background: s.dot,
        }}
      />
      {s.label}
    </span>
  )
}
