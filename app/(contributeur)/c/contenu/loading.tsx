import { Sk, SkCard, SkChipRow, SkShell } from '@/components/contributeur/skeletons'

/**
 * Skeleton de la bibliothèque /c/contenu (M6) : recherche, chips de filtre
 * (types puis statuts), compteur de résultats et cartes de contenu.
 */
export default function ContenuLoading() {
  return (
    <SkShell back>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 10, paddingTop: 4 }}>
        {/* Champ de recherche */}
        <div style={{ padding: '0 14px' }}>
          <Sk w="100%" h={44} r={12} />
        </div>
        {/* Chips type + statut */}
        <SkChipRow widths={[52, 84, 96, 80, 110, 76]} />
        <SkChipRow widths={[88, 86, 84, 64]} />
      </div>

      {/* Compteur de résultats */}
      <div style={{ padding: '10px 14px 0' }}>
        <Sk w={92} h={11} r={4} />
      </div>

      {/* Cartes */}
      <div style={{ padding: '10px 14px 8px', display: 'flex', flexDirection: 'column', gap: 8 }}>
        {[0, 1, 2, 3, 4, 5].map((i) => (
          <SkCard key={i} />
        ))}
      </div>
    </SkShell>
  )
}
