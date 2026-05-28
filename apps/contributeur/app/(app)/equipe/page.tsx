import Link from 'next/link'
import { ChevronRight, Eye, Plus, QrCode, Search, TriangleAlert } from 'lucide-react'
import { Avatar } from '@/components/ui/avatar'
import { ParishChip } from '@/components/ui/parish-chip'
import { RoleBadge } from '@/components/ui/role-badge'
import { CTopBar } from '@/components/shell/c-top-bar'
import type { ParishSlug } from '@/lib/constants/parishes'

export const dynamic = 'force-dynamic'

const ALL_PAROISSES: ParishSlug[] = ['bethleem', 'nde', 'caissargues', 'stpierre', 'stcesaire']

const EAP = [
  {
    id: '1',
    n: 'Marie-Hélène Blanc',
    role: 'Coordinatrice EAP',
    mission: 'Liturgie · Sacrements',
    on: true,
  },
  {
    id: '2',
    n: 'François Daléas',
    role: 'Économe',
    mission: 'Comptabilité · Bâti',
    on: true,
  },
  {
    id: '3',
    n: 'Anne Cardes',
    role: 'Catéchèse',
    mission: 'Caté primaire · 1ère com.',
    on: true,
  },
  {
    id: '4',
    n: 'Pierre Boyer',
    role: 'Communication',
    mission: 'Site · feuille paroissiale',
    on: true,
  },
  {
    id: '5',
    n: 'Hubert Vialle',
    role: 'Logistique',
    mission: 'Salles · matériel',
    warn: 'Mission à confirmer',
  },
]

export default function EquipeListPage() {
  return (
    <>
      <CTopBar
        back
        title="Équipe"
        subtitle="Bethléem · 14 membres"
        action={
          <button
            aria-label="Inviter"
            style={{
              width: 36,
              height: 36,
              borderRadius: 12,
              background: 'var(--c-primary)',
              color: '#F4EFE7',
              border: 'none',
              display: 'grid',
              placeItems: 'center',
            }}
          >
            <Plus size={16} />
          </button>
        }
      />

      <main className="contrib-scroll" style={{ paddingBottom: 110 }}>
        <div
          style={{
            padding: '4px 14px 10px',
            display: 'flex',
            gap: 6,
            overflowX: 'auto',
            scrollbarWidth: 'none',
          }}
        >
          <span className="chip dark">Tous · 14</span>
          <span className="chip outline">Prêtres · 1</span>
          <span className="chip outline">EAP · 5</span>
          <span className="chip outline">Bénévoles · 8</span>
        </div>

        <div style={{ padding: '0 14px 8px' }}>
          <div
            style={{
              display: 'flex',
              gap: 8,
              alignItems: 'center',
              height: 40,
              padding: '0 14px',
              background: 'var(--c-surface)',
              border: '1px solid var(--c-border)',
              borderRadius: 12,
            }}
          >
            <Search size={14} color="var(--c-text-muted)" />
            <input
              style={{
                flex: 1,
                background: 'transparent',
                border: 'none',
                outline: 'none',
                fontFamily: 'inherit',
                fontSize: 12.5,
                color: 'var(--c-text)',
              }}
              placeholder="Rechercher un membre…"
            />
          </div>
        </div>

        <div className="micro" style={{ color: 'var(--c-text-muted)', padding: '18px 16px 6px' }}>
          Curé
        </div>
        <div style={{ padding: '0 14px 8px' }}>
          <div className="surface" style={{ padding: 14, display: 'flex', gap: 12 }}>
            <Avatar name="Olivier Martin" size={52} color="var(--p-bethleem)" />
            <div style={{ flex: 1, minWidth: 0 }}>
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'flex-start',
                }}
              >
                <span style={{ fontSize: 14, fontWeight: 600 }}>P. Olivier Martin</span>
                <RoleBadge role="pretre" compact />
              </div>
              <div
                style={{
                  fontSize: 11,
                  color: 'var(--c-text-muted)',
                  marginTop: 3,
                }}
              >
                Curé · ordonné 2009
              </div>
              <div style={{ display: 'flex', gap: 4, marginTop: 8, flexWrap: 'wrap' }}>
                {ALL_PAROISSES.map((p) => (
                  <ParishChip key={p} slug={p} small short />
                ))}
              </div>
            </div>
          </div>
        </div>

        <div className="micro" style={{ color: 'var(--c-text-muted)', padding: '18px 16px 6px' }}>
          Équipe d&apos;animation pastorale
        </div>
        <div
          style={{
            padding: '0 14px',
            display: 'flex',
            flexDirection: 'column',
            gap: 8,
          }}
        >
          {EAP.map((m) => (
            <Link
              key={m.id}
              href={`/equipe/${m.id}`}
              style={{ textDecoration: 'none', color: 'inherit' }}
            >
              <div className="surface" style={{ padding: 12, display: 'flex', gap: 11 }}>
                <Avatar name={m.n} size={38} />
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'flex-start',
                    }}
                  >
                    <span style={{ fontSize: 13, fontWeight: 600 }}>{m.n}</span>
                    {m.on && <Eye size={13} color="var(--c-sage)" />}
                  </div>
                  <div
                    style={{
                      fontSize: 11,
                      color: 'var(--c-primary)',
                      marginTop: 1,
                      fontWeight: 500,
                    }}
                  >
                    {m.role}
                  </div>
                  <div
                    style={{
                      fontSize: 10.5,
                      color: 'var(--c-text-muted)',
                      marginTop: 2,
                    }}
                  >
                    {m.mission}
                  </div>
                  {m.warn && (
                    <div
                      style={{
                        fontSize: 10,
                        color: 'var(--c-or-deep)',
                        marginTop: 5,
                        display: 'inline-flex',
                        gap: 4,
                        alignItems: 'center',
                      }}
                    >
                      <TriangleAlert size={10} /> {m.warn}
                    </div>
                  )}
                </div>
                <ChevronRight size={14} color="var(--c-text-mute2)" />
              </div>
            </Link>
          ))}
        </div>

        <div style={{ padding: '20px 14px 24px' }}>
          <div
            className="surface-cream"
            style={{
              padding: 14,
              display: 'flex',
              gap: 11,
              alignItems: 'center',
            }}
          >
            <div
              style={{
                width: 36,
                height: 36,
                borderRadius: 999,
                background: 'var(--c-primary)',
                color: '#F4EFE7',
                display: 'grid',
                placeItems: 'center',
                flexShrink: 0,
              }}
            >
              <QrCode size={17} />
            </div>
            <div style={{ flex: 1 }}>
              <div style={{ fontSize: 12.5, fontWeight: 600 }}>Inviter un nouveau membre</div>
              <div
                style={{
                  fontSize: 10.5,
                  color: 'var(--c-text-muted)',
                  marginTop: 2,
                }}
              >
                QR code ou lien d&apos;invitation pré-rempli
              </div>
            </div>
            <ChevronRight size={14} color="var(--c-text-muted)" />
          </div>
        </div>
      </main>
    </>
  )
}
