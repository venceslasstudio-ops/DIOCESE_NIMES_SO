import { Sk, SkCard, SkChipRow, SkShell } from '@/components/contributeur/skeletons'

/**
 * Skeleton de l'inbox /c/moderation (M6) : en-tête « À traiter », chips de
 * filtre par type et cartes d'éléments à modérer (avec extrait).
 */
export default function ModerationLoading() {
  return (
    <SkShell>
      {/* En-tête */}
      <div style={{ padding: '4px 16px 6px' }}>
        <Sk w={92} h={18} r={999} style={{ marginBottom: 10 }} />
        <Sk w={150} h={26} r={6} />
        <Sk w="70%" h={12} r={4} style={{ marginTop: 12 }} />
      </div>

      {/* Chips de filtre */}
      <div style={{ padding: '12px 0 6px' }}>
        <SkChipRow widths={[48, 104, 110, 80, 86]} />
      </div>

      {/* Cartes de l'inbox */}
      <div style={{ padding: '8px 16px 0', display: 'flex', flexDirection: 'column', gap: 8 }}>
        {[0, 1, 2, 3, 4].map((i) => (
          <SkCard key={i} lines={3} />
        ))}
      </div>
    </SkShell>
  )
}
