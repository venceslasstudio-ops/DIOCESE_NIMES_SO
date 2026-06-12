import { Sk, SkShell } from '@/components/contributeur/skeletons'

/**
 * Skeleton générique léger de /c/publier (M6) : titre + grille de tuiles de
 * choix de type. Volontairement neutre — l'écran réel varie (choix ou
 * composer) selon `?type=`.
 */
export default function PublierLoading() {
  return (
    <SkShell back>
      <div style={{ padding: '14px 16px 6px' }}>
        <Sk w="58%" h={24} r={6} />
        <Sk w="80%" h={12} r={4} style={{ marginTop: 12 }} />
      </div>
      <div
        style={{
          padding: '12px 16px',
          display: 'grid',
          gridTemplateColumns: '1fr 1fr',
          gap: 8,
        }}
      >
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="surface" style={{ padding: 16 }}>
            <Sk w={38} h={38} r={12} />
            <Sk w="64%" h={12} r={4} style={{ marginTop: 12 }} />
            <Sk w="84%" h={9} r={4} style={{ marginTop: 8 }} />
          </div>
        ))}
      </div>
    </SkShell>
  )
}
