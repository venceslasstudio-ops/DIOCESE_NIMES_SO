import { Sk, SkShell } from '@/components/contributeur/skeletons'

/**
 * Skeleton de /c/notifications (M14). Route de compat redirigeant vers
 * `/c/alertes` (renommage B0) — squelette aligné sur le centre d'alertes
 * (rangées tuile + titre + corps + horodatage).
 */
export default function NotificationsLoading() {
  return (
    <SkShell back>
      <div style={{ padding: '10px 14px 24px', display: 'flex', flexDirection: 'column', gap: 4 }}>
        {[0, 1, 2, 3, 4, 5].map((i) => (
          <div key={i} style={{ display: 'flex', gap: 12, padding: 12 }}>
            <Sk w={38} h={38} r={12} />
            <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 6 }}>
              <Sk w="64%" h={13} r={4} />
              <Sk w="86%" h={10} r={4} />
            </div>
            <Sk w={36} h={10} r={4} />
          </div>
        ))}
      </div>
    </SkShell>
  )
}
