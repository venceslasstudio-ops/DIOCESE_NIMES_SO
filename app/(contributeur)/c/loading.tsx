import { Sk, SkCard, SkKpi, SkSectionTitle, SkShell } from '@/components/contributeur/skeletons'

/**
 * Skeleton du dashboard /c (M6) : salutation, tuiles « À faire maintenant »,
 * tuiles Publier, activité récente. Sert aussi de fallback générique aux
 * segments enfants sans loading.tsx dédié.
 */
export default function DashboardLoading() {
  return (
    <SkShell>
      {/* Salutation */}
      <div style={{ padding: '6px 16px 6px' }}>
        <Sk w={84} h={18} r={999} style={{ marginBottom: 10 }} />
        <Sk w="62%" h={24} r={6} />
        <Sk w="44%" h={24} r={6} style={{ marginTop: 6 }} />
        <Sk w="78%" h={12} r={4} style={{ marginTop: 12 }} />
      </div>

      {/* À faire maintenant */}
      <SkSectionTitle w={150} />
      <div style={{ padding: '0 16px', display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
        <SkKpi />
        <SkKpi />
        <SkKpi />
        <SkKpi />
      </div>

      {/* Publier */}
      <SkSectionTitle w={68} />
      <div
        style={{ padding: '0 16px', display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 8 }}
      >
        {[0, 1, 2].map((i) => (
          <div key={i} className="surface" style={{ padding: '14px 12px' }}>
            <Sk w={34} h={34} r={12} />
            <Sk w={56} h={10} r={4} style={{ marginTop: 10 }} />
          </div>
        ))}
      </div>

      {/* Activité */}
      <SkSectionTitle w={110} />
      <div style={{ padding: '0 16px', display: 'flex', flexDirection: 'column', gap: 8 }}>
        <SkCard />
        <SkCard />
        <SkCard />
      </div>
    </SkShell>
  )
}
