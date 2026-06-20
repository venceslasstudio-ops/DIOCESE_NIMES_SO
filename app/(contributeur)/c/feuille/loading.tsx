import { Sk, SkSectionTitle, SkShell } from '@/components/contributeur/skeletons'

/**
 * Skeleton de /c/feuille (M14) : sélecteur de semaine, édition principale
 * avec aperçu PDF, puis les éditions des autres paroisses.
 */
export default function FeuilleLoading() {
  return (
    <SkShell back>
      {/* Sélecteur de semaine */}
      <div style={{ padding: '4px 14px 14px' }}>
        <Sk w="100%" h={64} r={16} />
      </div>

      {/* Édition principale (aperçu PDF) */}
      <SkSectionTitle w={170} />
      <div style={{ padding: '0 14px 14px' }}>
        <div className="surface" style={{ overflow: 'hidden', padding: 0 }}>
          <Sk w="100%" h={220} r={0} />
          <div style={{ padding: 14, display: 'flex', flexDirection: 'column', gap: 10 }}>
            <Sk w="60%" h={13} r={4} />
            <div style={{ display: 'flex', gap: 6 }}>
              <Sk w="50%" h={38} r={12} />
              <Sk w="50%" h={38} r={12} />
            </div>
          </div>
        </div>
      </div>

      {/* Autres paroisses */}
      <SkSectionTitle w={190} />
      <div style={{ padding: '0 14px', display: 'flex', flexDirection: 'column', gap: 8 }}>
        {[0, 1, 2, 3].map((i) => (
          <div
            key={i}
            className="surface"
            style={{ padding: 12, display: 'flex', gap: 12, alignItems: 'center' }}
          >
            <Sk w={44} h={56} r={6} />
            <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 7 }}>
              <Sk w="55%" h={12} r={4} />
              <Sk w={64} h={16} r={999} />
              <Sk w="42%" h={9} r={4} />
            </div>
          </div>
        ))}
      </div>
    </SkShell>
  )
}
