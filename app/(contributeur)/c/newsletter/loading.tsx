import { Sk, SkKpi, SkSectionTitle, SkShell } from '@/components/contributeur/skeletons'

/**
 * Skeleton de /c/newsletter (M14) : trois KPI (abonnés / ouverture / clics),
 * objet de l'email, puis la liste des sections sélectionnables.
 */
export default function NewsletterLoading() {
  return (
    <SkShell back>
      {/* KPI */}
      <div
        style={{
          padding: '4px 14px 14px',
          display: 'grid',
          gridTemplateColumns: '1fr 1fr 1fr',
          gap: 6,
        }}
      >
        <SkKpi />
        <SkKpi />
        <SkKpi />
      </div>

      {/* Objet */}
      <div style={{ padding: '0 16px 8px' }}>
        <Sk w={90} h={9} r={4} style={{ marginBottom: 8 }} />
        <Sk w="100%" h={48} r={12} />
      </div>

      {/* Sections */}
      <SkSectionTitle w={150} />
      <div style={{ padding: '0 14px', display: 'flex', flexDirection: 'column', gap: 6 }}>
        {[0, 1, 2, 3, 4, 5].map((i) => (
          <div
            key={i}
            className="surface"
            style={{ padding: '12px 14px', display: 'flex', alignItems: 'center', gap: 11 }}
          >
            <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 6 }}>
              <Sk w="56%" h={12} r={4} />
              <Sk w="40%" h={9} r={4} />
            </div>
            <Sk w={40} h={22} r={999} />
          </div>
        ))}
      </div>
    </SkShell>
  )
}
