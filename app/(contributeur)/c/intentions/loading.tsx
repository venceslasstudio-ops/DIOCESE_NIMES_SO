import { Sk, SkCard, SkShell } from '@/components/contributeur/skeletons'

/**
 * Skeleton de /c/intentions (M14) : barre d'onglets segmentée
 * (« En attente » / « Approuvées ») puis cartes d'intentions.
 */
export default function IntentionsLoading() {
  return (
    <SkShell back>
      {/* Onglets segmentés */}
      <div style={{ padding: '4px 14px 0' }}>
        <Sk w="100%" h={46} r={999} />
      </div>

      {/* Cartes */}
      <div style={{ padding: '14px 14px 24px', display: 'flex', flexDirection: 'column', gap: 8 }}>
        {[0, 1, 2, 3, 4].map((i) => (
          <SkCard key={i} lines={3} />
        ))}
      </div>
    </SkShell>
  )
}
