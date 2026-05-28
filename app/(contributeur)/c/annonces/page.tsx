/* eslint-disable jsx-a11y/aria-role -- "role" prop here is a domain role, not an ARIA role */
import Link from 'next/link'

import {
  CFab,
  CFrame,
  CNavbar,
  CTopBar,
  ParishChip,
  StatusBar,
  StatusChip,
  type ParishSlug,
  type Status,
} from '@/components/contributeur/primitives'
import { I } from '@/components/contributeur/icons'

export const dynamic = 'force-dynamic'

export const metadata = { title: 'Annonces' }

interface Item {
  st: Status
  t: string
  p: ParishSlug | 'all'
  c: string
  a: string
  date: string
  v?: string
  r?: string
  note?: string
}

const ITEMS: Item[] = [
  {
    st: 'pending',
    t: 'Kermesse paroissiale 2026 — appel aux bénévoles',
    p: 'nde-short',
    c: 'var(--p-nde)',
    a: 'Claire Roux',
    date: 'il y a 5 h',
  },
  {
    st: 'published',
    t: 'Pèlerinage diocésain à Lourdes — inscriptions ouvertes',
    p: 'bethleem',
    c: 'var(--p-bethleem)',
    a: 'P. Olivier',
    date: 'il y a 3 h',
    v: '248',
    r: '42',
  },
  {
    st: 'scheduled',
    t: 'Quête impérée pour les vocations',
    p: 'all',
    c: 'var(--c-primary)',
    a: 'P. Olivier',
    date: 'dim. 19 mai · 07:00',
    note: 'Publication programmée',
  },
  {
    st: 'rejected',
    t: 'Repas partagé après la messe',
    p: 'nde-short',
    c: 'var(--p-nde)',
    a: 'Claire Roux (vous)',
    date: 'hier',
    note: '« Préciser la date svp »',
  },
  {
    st: 'published',
    t: 'Reprise du chapelet médité',
    p: 'stcesaire',
    c: 'var(--p-stcesaire)',
    a: 'EAP St-Césaire',
    date: 'il y a 2 j',
    v: '112',
    r: '18',
  },
]

export default function AnnoncesPage() {
  return (
    <CFrame>
      <StatusBar />
      <CTopBar
        role="pretre"
        back="/c"
        title="Annonces"
        subtitle="34 publications · 3 en attente"
        action={
          <button
            type="button"
            aria-label="Filtres"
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
            <I.filter size={16} />
          </button>
        }
      />

      <div className="c-scroll" style={{ paddingBottom: 110 }}>
        {/* Search */}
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
            <I.search size={15} color="var(--c-text-muted)" />
            <input
              style={{
                flex: 1,
                background: 'transparent',
                border: 'none',
                outline: 'none',
                fontFamily: 'inherit',
                fontSize: 13,
              }}
              placeholder="Rechercher une annonce…"
              aria-label="Rechercher une annonce"
            />
          </div>
        </div>

        {/* Filter chips */}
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
            style={{ background: 'var(--c-sage-soft)', borderColor: 'transparent' }}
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
          <button
            type="button"
            style={{
              fontSize: 11,
              color: 'var(--c-primary)',
              fontWeight: 600,
              background: 'transparent',
              border: 'none',
              padding: 0,
              cursor: 'pointer',
            }}
          >
            Sélectionner
          </button>
        </div>

        {/* Items */}
        <div
          style={{
            padding: '10px 14px 8px',
            display: 'flex',
            flexDirection: 'column',
            gap: 8,
          }}
        >
          {ITEMS.map((it, i) => (
            <article key={i} className="surface" style={{ overflow: 'hidden' }}>
              <div style={{ display: 'flex', gap: 10, padding: 12 }}>
                <div
                  style={{
                    width: 64,
                    height: 64,
                    borderRadius: 10,
                    flexShrink: 0,
                    overflow: 'hidden',
                    background: `repeating-linear-gradient(135deg, ${it.c}22, ${it.c}22 6px, transparent 6px, transparent 12px), ${it.c}11`,
                    display: 'grid',
                    placeItems: 'center',
                  }}
                >
                  <span
                    style={{
                      fontFamily: 'var(--ff-mono)',
                      fontSize: 8,
                      fontWeight: 600,
                      color: it.c,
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
                    <button
                      type="button"
                      aria-label="Actions"
                      style={{
                        background: 'transparent',
                        border: 'none',
                        color: 'var(--c-text-muted)',
                        padding: 0,
                      }}
                    >
                      <I.kebab size={15} />
                    </button>
                  </div>
                  <div style={{ fontSize: 13, fontWeight: 600, lineHeight: 1.25, marginBottom: 4 }}>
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
                      <ParishChip slug={it.p} small />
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
                  ) : it.v ? (
                    <div
                      style={{
                        display: 'flex',
                        gap: 10,
                        marginTop: 6,
                        fontSize: 10.5,
                        color: 'var(--c-text-muted)',
                      }}
                    >
                      <span style={{ display: 'inline-flex', gap: 3, alignItems: 'center' }}>
                        <I.eye size={11} /> {it.v}
                      </span>
                      <span style={{ display: 'inline-flex', gap: 3, alignItems: 'center' }}>
                        <I.heart size={11} /> {it.r}
                      </span>
                    </div>
                  ) : null}
                </div>
              </div>
            </article>
          ))}
        </div>
      </div>

      <CFab label="Annoncer" href="/c/annonces/nouvelle" />
      <CNavbar active="contenu" role="pretre" badge={{ contenu: 3 }} />
      <Link
        href="/c/annonces/lourdes"
        aria-hidden="true"
        tabIndex={-1}
        style={{ display: 'none' }}
      />
    </CFrame>
  )
}
