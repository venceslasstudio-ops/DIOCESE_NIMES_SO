import Link from 'next/link'
import { Eye, Filter, Heart, MoreVertical, Search } from 'lucide-react'
import { ParishChip } from '@/components/ui/parish-chip'
import { StatusChip, type ContentStatus } from '@/components/ui/status-chip'
import { CFab } from '@/components/shell/c-fab'
import { CTopBar } from '@/components/shell/c-top-bar'
import type { ParishSlug } from '@/lib/constants/parishes'
import { PARISHES } from '@/lib/constants/parishes'

export const dynamic = 'force-dynamic'

type Item = {
  id: string
  st: ContentStatus
  t: string
  p: ParishSlug | 'all'
  a: string
  date: string
  v: string
  r: string
  note?: string
}

const ITEMS: Item[] = [
  {
    id: '1',
    st: 'pending',
    t: 'Kermesse paroissiale 2026 — appel aux bénévoles',
    p: 'nde',
    a: 'Claire Roux',
    date: 'il y a 5 h',
    v: '—',
    r: '—',
  },
  {
    id: '2',
    st: 'published',
    t: 'Pèlerinage diocésain à Lourdes — inscriptions ouvertes',
    p: 'bethleem',
    a: 'P. Olivier',
    date: 'il y a 3 h',
    v: '248',
    r: '42',
  },
  {
    id: '3',
    st: 'scheduled',
    t: 'Quête impérée pour les vocations',
    p: 'all',
    a: 'P. Olivier',
    date: 'dim. 19 mai · 07:00',
    v: '—',
    r: '—',
    note: 'Publication programmée',
  },
  {
    id: '4',
    st: 'rejected',
    t: 'Repas partagé après la messe',
    p: 'nde',
    a: 'Claire Roux (vous)',
    date: 'hier',
    v: '—',
    r: '—',
    note: '« Préciser la date svp »',
  },
  {
    id: '5',
    st: 'published',
    t: 'Reprise du chapelet médité',
    p: 'stcesaire',
    a: 'EAP St-Césaire',
    date: 'il y a 2 j',
    v: '112',
    r: '18',
  },
]

function colorFor(p: ParishSlug | 'all'): string {
  if (p === 'all') return 'var(--c-primary)'
  return PARISHES[p].couleur
}

export default function AnnoncesListPage() {
  return (
    <>
      <CTopBar
        back
        title="Annonces"
        subtitle="34 publications · 3 en attente"
        action={
          <button
            aria-label="Filtrer"
            style={{
              width: 36,
              height: 36,
              borderRadius: 12,
              background: 'var(--c-surface)',
              border: '1px solid var(--c-border)',
              display: 'grid',
              placeItems: 'center',
              color: 'var(--c-primary)',
            }}
          >
            <Filter size={16} />
          </button>
        }
      />

      <main className="contrib-scroll" style={{ paddingBottom: 110 }}>
        <div style={{ padding: '4px 14px 12px' }}>
          <div
            style={{
              display: 'flex',
              gap: 8,
              alignItems: 'center',
              height: 42,
              padding: '0 14px',
              background: 'var(--c-surface)',
              border: '1px solid var(--c-border)',
              borderRadius: 12,
            }}
          >
            <Search size={15} color="var(--c-text-muted)" />
            <input
              style={{
                flex: 1,
                background: 'transparent',
                border: 'none',
                outline: 'none',
                fontFamily: 'inherit',
                fontSize: 13,
                color: 'var(--c-text)',
              }}
              placeholder="Rechercher une annonce…"
            />
          </div>
        </div>

        <div
          style={{
            padding: '0 14px 10px',
            display: 'flex',
            gap: 6,
            overflowX: 'auto',
            scrollbarWidth: 'none',
          }}
        >
          <span className="chip dark">Toutes · 34</span>
          <span
            className="chip outline"
            style={{
              background: 'var(--c-warning-bg)',
              color: 'var(--c-warning)',
              borderColor: 'transparent',
            }}
          >
            À valider · 3
          </span>
          <span className="chip outline">Brouillons · 5</span>
          <span className="chip outline">Programmées · 2</span>
          <span className="chip outline">Archivées</span>
        </div>

        <div
          style={{
            padding: '0 14px 4px',
            display: 'flex',
            gap: 6,
            overflowX: 'auto',
            scrollbarWidth: 'none',
          }}
        >
          <span className="chip outline">Toutes paroisses</span>
          <span
            className="chip outline"
            style={{
              background: 'var(--c-sage-soft)',
              borderColor: 'transparent',
            }}
          >
            ↓ Date desc
          </span>
        </div>

        <div
          style={{
            padding: '8px 14px 0',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
          }}
        >
          <span style={{ fontSize: 11, color: 'var(--c-text-muted)' }}>34 résultats</span>
          <span
            style={{
              fontSize: 11,
              color: 'var(--c-primary)',
              fontWeight: 600,
            }}
          >
            Sélectionner
          </span>
        </div>

        <div
          style={{
            padding: '10px 14px 8px',
            display: 'flex',
            flexDirection: 'column',
            gap: 8,
          }}
        >
          {ITEMS.map((it) => {
            const c = colorFor(it.p)
            return (
              <Link
                key={it.id}
                href={`/contenu/annonces/${it.id}`}
                style={{
                  textDecoration: 'none',
                  color: 'inherit',
                  display: 'block',
                }}
              >
                <div className="surface" style={{ overflow: 'hidden' }}>
                  <div style={{ display: 'flex', gap: 10, padding: 12 }}>
                    <div
                      style={{
                        width: 64,
                        height: 64,
                        borderRadius: 10,
                        flexShrink: 0,
                        overflow: 'hidden',
                        background: `repeating-linear-gradient(135deg, color-mix(in srgb, ${c} 14%, transparent), color-mix(in srgb, ${c} 14%, transparent) 6px, transparent 6px, transparent 12px), color-mix(in srgb, ${c} 7%, transparent)`,
                        display: 'grid',
                        placeItems: 'center',
                      }}
                    >
                      <span
                        style={{
                          fontFamily: 'var(--ff-mono)',
                          fontSize: 8,
                          fontWeight: 600,
                          color: c,
                          padding: '1px 4px',
                          background: 'rgba(255,255,255,0.85)',
                          borderRadius: 3,
                          textTransform: 'uppercase',
                          letterSpacing: 0.4,
                        }}
                      >
                        IMG
                      </span>
                    </div>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div
                        style={{
                          display: 'flex',
                          justifyContent: 'space-between',
                          gap: 6,
                          marginBottom: 5,
                        }}
                      >
                        <StatusChip status={it.st} />
                        <span
                          style={{
                            color: 'var(--c-text-muted)',
                            padding: 0,
                            background: 'transparent',
                            border: 'none',
                          }}
                        >
                          <MoreVertical size={15} />
                        </span>
                      </div>
                      <div
                        style={{
                          fontSize: 13,
                          fontWeight: 600,
                          lineHeight: 1.25,
                          marginBottom: 4,
                        }}
                      >
                        {it.t}
                      </div>
                      <div
                        style={{
                          display: 'flex',
                          gap: 6,
                          alignItems: 'center',
                          flexWrap: 'wrap',
                        }}
                      >
                        {it.p === 'all' ? (
                          <span style={{ fontSize: 10, color: 'var(--c-text-muted)' }}>
                            5 paroisses
                          </span>
                        ) : (
                          <ParishChip slug={it.p} small short />
                        )}
                        <span style={{ fontSize: 10, color: 'var(--c-text-mute2)' }}>·</span>
                        <span style={{ fontSize: 10, color: 'var(--c-text-muted)' }}>
                          {it.a} · {it.date}
                        </span>
                      </div>
                      {it.note ? (
                        <div
                          style={{
                            fontSize: 10.5,
                            color: it.st === 'rejected' ? 'var(--c-warning)' : 'var(--c-or-deep)',
                            marginTop: 6,
                            fontStyle: 'italic',
                          }}
                        >
                          {it.note}
                        </div>
                      ) : (
                        it.v !== '—' && (
                          <div
                            style={{
                              display: 'flex',
                              gap: 10,
                              marginTop: 6,
                              fontSize: 10.5,
                              color: 'var(--c-text-muted)',
                            }}
                          >
                            <span
                              style={{
                                display: 'inline-flex',
                                gap: 3,
                                alignItems: 'center',
                              }}
                            >
                              <Eye size={11} /> {it.v}
                            </span>
                            <span
                              style={{
                                display: 'inline-flex',
                                gap: 3,
                                alignItems: 'center',
                              }}
                            >
                              <Heart size={11} /> {it.r}
                            </span>
                          </div>
                        )
                      )}
                    </div>
                  </div>
                </div>
              </Link>
            )
          })}
        </div>
      </main>

      <CFab label="Annoncer" href="/contenu/annonces/nouvelle" />
    </>
  )
}
