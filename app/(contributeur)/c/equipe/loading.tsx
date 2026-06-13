import { Sk, SkCard, SkChipRow, SkSectionTitle, SkShell } from '@/components/contributeur/skeletons'

/**
 * Skeleton de /c/equipe (M14) : chips de filtre par rôle, champ de
 * recherche, carte du curé puis rangées de l'équipe d'animation.
 */
export default function EquipeLoading() {
  return (
    <SkShell back>
      <div style={{ paddingTop: 4 }}>
        <SkChipRow widths={[64, 84, 70, 96]} />
      </div>

      {/* Recherche */}
      <div style={{ padding: '12px 14px 0' }}>
        <Sk w="100%" h={40} r={12} />
      </div>

      {/* Curé */}
      <SkSectionTitle w={48} />
      <div style={{ padding: '0 14px 8px' }}>
        <SkCard lines={3} />
      </div>

      {/* EAP */}
      <SkSectionTitle w={170} />
      <div style={{ padding: '0 14px', display: 'flex', flexDirection: 'column', gap: 8 }}>
        {[0, 1, 2, 3, 4].map((i) => (
          <SkCard key={i} lines={3} />
        ))}
      </div>
    </SkShell>
  )
}
