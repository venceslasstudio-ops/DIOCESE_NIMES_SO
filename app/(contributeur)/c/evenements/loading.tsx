import { Sk, SkCard, SkChipRow, SkShell } from '@/components/contributeur/skeletons'

/**
 * Skeleton de /c/evenements (M14). Route de compat redirigeant vers la
 * bibliothèque unifiée `/c/contenu?type=evenement` — squelette aligné sur
 * la bibliothèque (recherche + chips + cartes).
 */
export default function EvenementsLoading() {
  return (
    <SkShell back>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 10, paddingTop: 4 }}>
        <div style={{ padding: '0 14px' }}>
          <Sk w="100%" h={44} r={12} />
        </div>
        <SkChipRow widths={[52, 84, 96, 80, 110, 76]} />
        <SkChipRow widths={[88, 86, 84, 64]} />
      </div>
      <div style={{ padding: '10px 14px 8px', display: 'flex', flexDirection: 'column', gap: 8 }}>
        {[0, 1, 2, 3, 4].map((i) => (
          <SkCard key={i} />
        ))}
      </div>
    </SkShell>
  )
}
