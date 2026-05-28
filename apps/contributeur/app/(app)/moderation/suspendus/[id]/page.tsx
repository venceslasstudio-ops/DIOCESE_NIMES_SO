import { Avatar } from '@/components/ui/avatar'
import { ParishChip } from '@/components/ui/parish-chip'
import { CTopBar } from '@/components/shell/c-top-bar'
import type { ParishSlug } from '@/lib/constants/parishes'

export const dynamic = 'force-dynamic'

type Sus = {
  n: string
  r: string
  end: string
  by: string
  p: ParishSlug
  perm?: boolean
}

const SUS: Sus[] = [
  {
    n: 'Jean-Luc Mercier',
    r: 'Diffamation répétée',
    end: 'Levée le 22 mai (7 j)',
    by: 'S. Auriol',
    p: 'stpierre',
  },
  {
    n: 'Marie-Sophie B.',
    r: 'Spam commercial',
    end: 'Levée le 1 juin (14 j)',
    by: 'S. Auriol',
    p: 'bethleem',
  },
  {
    n: 'Anonyme #4218',
    r: 'Création de faux comptes',
    end: 'Suspension perpétuelle',
    by: 'Y. Vidal',
    p: 'nde',
    perm: true,
  },
  {
    n: 'T. Lacombe',
    r: 'Insultes envers contributeurs',
    end: 'Levée le 18 mai (24 h)',
    by: 'S. Auriol',
    p: 'stcesaire',
  },
]

export default function SuspendusPage() {
  return (
    <>
      <CTopBar back title="Comptes suspendus" subtitle="4 actifs · 12 historique" />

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
          <span className="chip dark">Actifs · 4</span>
          <span className="chip outline">Levés · 12</span>
          <span className="chip outline">Bannis perpétuels · 1</span>
        </div>

        <div
          style={{
            padding: '0 14px 24px',
            display: 'flex',
            flexDirection: 'column',
            gap: 8,
          }}
        >
          {SUS.map((s, i) => (
            <div key={i} className="surface" style={{ padding: 12 }}>
              <div style={{ display: 'flex', gap: 11 }}>
                <Avatar name={s.n} size={40} />
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      gap: 6,
                      alignItems: 'flex-start',
                    }}
                  >
                    <span style={{ fontSize: 13, fontWeight: 600 }}>{s.n}</span>
                    {s.perm ? (
                      <span
                        className="chip"
                        style={{
                          background: 'var(--c-warning-bg)',
                          color: 'var(--c-warning)',
                          fontSize: 9.5,
                        }}
                      >
                        perpétuel
                      </span>
                    ) : (
                      <span className="chip outline" style={{ fontSize: 9.5 }}>
                        suspendu
                      </span>
                    )}
                  </div>
                  <div
                    style={{
                      fontSize: 11,
                      color: 'var(--c-text-muted)',
                      marginTop: 2,
                    }}
                  >
                    Motif : <span style={{ color: 'var(--c-text)' }}>{s.r}</span>
                  </div>
                  <div
                    style={{
                      display: 'flex',
                      gap: 8,
                      marginTop: 6,
                      alignItems: 'center',
                      flexWrap: 'wrap',
                    }}
                  >
                    <ParishChip slug={s.p} small short />
                    <span style={{ fontSize: 10, color: 'var(--c-text-muted)' }}>
                      · par {s.by} · {s.end}
                    </span>
                  </div>
                </div>
              </div>
              <div style={{ display: 'flex', gap: 6, marginTop: 10 }}>
                <button
                  className="btn btn-secondary"
                  style={{
                    height: 32,
                    fontSize: 10.5,
                    padding: '0 12px',
                    flex: 1,
                  }}
                >
                  Détails
                </button>
                {!s.perm && (
                  <button
                    className="btn btn-ghost"
                    style={{
                      height: 32,
                      fontSize: 10.5,
                      padding: '0 12px',
                      color: 'var(--c-primary)',
                      border: '1px solid var(--c-border)',
                    }}
                  >
                    Lever maintenant
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      </main>
    </>
  )
}
