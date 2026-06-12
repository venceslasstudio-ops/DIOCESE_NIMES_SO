import { Sk, SkRow, SkSectionTitle, SkShell } from '@/components/contributeur/skeletons'

/**
 * Skeleton du profil /c/profil (M6) : identité (avatar, nom, email, badges),
 * paroisses, puis les deux listes à rangées (Mon compte, Outils).
 */
export default function ProfilLoading() {
  return (
    <SkShell>
      {/* Identité */}
      <div style={{ padding: '14px 16px 4px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
          <Sk w={64} h={64} r={999} />
          <div style={{ display: 'flex', flexDirection: 'column', gap: 7 }}>
            <Sk w={150} h={18} r={5} />
            <Sk w={190} h={11} r={4} />
            <Sk w={84} h={18} r={999} />
          </div>
        </div>
        <div style={{ display: 'flex', gap: 6, marginTop: 12 }}>
          <Sk w={92} h={20} r={999} />
          <Sk w={70} h={20} r={999} />
        </div>
      </div>

      {/* Mon compte */}
      <SkSectionTitle w={86} />
      <div style={{ padding: '0 14px' }}>
        <div className="surface" style={{ padding: '0 14px' }}>
          <SkRow />
          <SkRow />
          <SkRow last />
        </div>
      </div>

      {/* Outils */}
      <SkSectionTitle w={56} />
      <div style={{ padding: '0 14px' }}>
        <div className="surface" style={{ padding: '0 14px' }}>
          <SkRow />
          <SkRow />
          <SkRow last />
        </div>
      </div>
    </SkShell>
  )
}
