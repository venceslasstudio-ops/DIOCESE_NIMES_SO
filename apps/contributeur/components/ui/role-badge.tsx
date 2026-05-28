import { ROLES, type RoleId } from '@/lib/constants/roles'

type RoleBadgeProps = {
  role: RoleId
  compact?: boolean
}

export function RoleBadge({ role, compact = false }: RoleBadgeProps) {
  const r = ROLES[role]
  return (
    <span
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: 5,
        padding: compact ? '2px 7px' : '3px 9px',
        borderRadius: 9999,
        background: r.bg,
        color: r.color,
        fontSize: 9.5,
        fontWeight: 600,
        letterSpacing: 0.08,
        textTransform: 'uppercase',
      }}
    >
      <span
        style={{
          width: 5,
          height: 5,
          borderRadius: 999,
          background: r.color,
        }}
      />
      {compact ? r.short : r.label}
    </span>
  )
}
