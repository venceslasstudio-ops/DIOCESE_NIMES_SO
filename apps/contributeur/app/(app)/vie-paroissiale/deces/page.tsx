import Link from 'next/link'
import { Cross, Plus } from 'lucide-react'
import { ParishChip } from '@/components/ui/parish-chip'
import { StatusChip, type ContentStatus } from '@/components/ui/status-chip'
import { CFab } from '@/components/shell/c-fab'
import { CTopBar } from '@/components/shell/c-top-bar'
import type { ParishSlug } from '@/lib/constants/parishes'

export const dynamic = 'force-dynamic'

type Item = {
  n: string
  age: number
  ob: string
  p: ParishSlug
  st: ContentStatus
  views?: number
  cond?: number
}

const ITEMS: Item[] = [
  {
    n: 'Jeanne Boyer',
    age: 92,
    ob: 'Ven. 17 mai · 14:30 · St-Pierre',
    p: 'stpierre',
    st: 'published',
    views: 412,
    cond: 38,
  },
  {
    n: 'Henri Lavoine',
    age: 78,
    ob: 'Lun. 19 mai · 10:00 · Bethléem',
    p: 'bethleem',
    st: 'published',
    views: 184,
    cond: 12,
  },
  {
    n: 'Madeleine Roussel',
    age: 86,
    ob: 'À planifier',
    p: 'nde',
    st: 'pending',
  },
  {
    n: 'Pierre Astier',
    age: 71,
    ob: 'Mer. 21 mai · 11:00 · St-Césaire',
    p: 'stcesaire',
    st: 'scheduled',
  },
]

export default function DecesListPage() {
  return (
    <>
      <CTopBar
        back
        title="Vie sacramentelle"
        subtitle="Décès · 4 récents"
        action={
          <Link
            href="/vie-paroissiale/deces/nouveau"
            aria-label="Nouveau décès"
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
          </Link>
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
          <span className="chip dark">Décès</span>
          <span className="chip outline">Mariages</span>
          <span className="chip outline">Baptêmes</span>
          <span className="chip outline">Confirmations</span>
        </div>

        <div
          style={{
            padding: '8px 14px 24px',
            display: 'flex',
            flexDirection: 'column',
            gap: 8,
          }}
        >
          {ITEMS.map((it, i) => (
            <div key={i} className="surface" style={{ padding: 12, display: 'flex', gap: 12 }}>
              <div
                style={{
                  width: 48,
                  height: 48,
                  borderRadius: 12,
                  background: 'var(--c-sage-soft)',
                  color: 'var(--c-primary)',
                  display: 'grid',
                  placeItems: 'center',
                  flexShrink: 0,
                }}
              >
                <Cross size={18} />
              </div>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    gap: 6,
                    alignItems: 'flex-start',
                  }}
                >
                  <span
                    style={{
                      fontFamily: 'var(--ff-display)',
                      fontSize: 15,
                      fontWeight: 500,
                      lineHeight: 1.2,
                    }}
                  >
                    {it.n}
                  </span>
                  <StatusChip status={it.st} />
                </div>
                <div
                  style={{
                    fontSize: 11,
                    color: 'var(--c-text-muted)',
                    marginTop: 4,
                  }}
                >
                  {it.age} ans · {it.ob}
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
                  <ParishChip slug={it.p} small short />
                  {it.views !== undefined && (
                    <span style={{ fontSize: 10, color: 'var(--c-text-muted)' }}>
                      · {it.views} vues · {it.cond} condoléances
                    </span>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      </main>

      <CFab label="Annoncer un décès" href="/vie-paroissiale/deces/nouveau" />
    </>
  )
}
