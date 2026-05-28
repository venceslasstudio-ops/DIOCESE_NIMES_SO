/* eslint-disable jsx-a11y/aria-role */
import {
  CFrame,
  CNavbar,
  CTopBar,
  ParishChip,
  StatusBar,
  type ParishSlug,
} from '@/components/contributeur/primitives'
import { I } from '@/components/contributeur/icons'

export const dynamic = 'force-dynamic'

export const metadata = { title: 'Intentions de prière' }

interface Intention {
  type: string
  t: string
  by: string
  anon: boolean
  p: ParishSlug
  time: string
}

const INTENTIONS: Intention[] = [
  {
    type: 'Pour la santé',
    t: "« Pour mon père malade, qu'il retrouve la paix et le courage. »",
    by: 'M. D.',
    anon: true,
    p: 'nde-short',
    time: 'il y a 2 h',
  },
  {
    type: 'Action de grâces',
    t: '« Pour la guérison inattendue de Pierre, merci Seigneur. »',
    by: 'Famille Roux',
    anon: false,
    p: 'stcesaire',
    time: 'il y a 4 h',
  },
  {
    type: 'Pour un défunt',
    t: "« Pour mon mari Jean, parti il y a 10 ans. Qu'il soit auprès de toi. »",
    by: 'Anonyme',
    anon: true,
    p: 'bethleem',
    time: 'hier',
  },
  {
    type: 'Pour des vocations',
    t: '« Pour que notre paroisse accueille un nouveau séminariste cette année. »',
    by: 'EAP NDE',
    anon: false,
    p: 'nde-short',
    time: 'hier',
  },
  {
    type: 'Discernement',
    t: "« Pour ma fille qui doute, qu'elle trouve son chemin… »",
    by: 'Anonyme',
    anon: true,
    p: 'stpierre',
    time: 'il y a 2 j',
  },
]

export default function IntentionsPage() {
  return (
    <CFrame>
      <StatusBar />
      <CTopBar
        role="pretre"
        back="/c"
        title="Intentions de prière"
        subtitle="14 reçues · 23 priées · 2 déclinées"
        action={
          <button
            type="button"
            aria-label="Liste imprimable"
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
            <I.doc size={15} />
          </button>
        }
      />

      <div className="c-scroll" style={{ paddingBottom: 110 }}>
        <div
          style={{
            padding: '4px 14px 10px',
            display: 'flex',
            gap: 6,
            overflowX: 'auto',
            scrollbarWidth: 'none',
          }}
        >
          <span className="chip dark">À traiter · 14</span>
          <span className="chip outline">Anonymes</span>
          <span className="chip outline">Identifiées</span>
          <span className="chip outline">Toutes paroisses</span>
        </div>

        <div style={{ padding: '0 14px 14px' }}>
          <div
            className="surface-cream"
            style={{ padding: 14, display: 'flex', gap: 11, alignItems: 'center' }}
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
              }}
            >
              <I.doc size={16} />
            </div>
            <div style={{ flex: 1 }}>
              <div style={{ fontSize: 12.5, fontWeight: 600 }}>Imprimer pour la messe</div>
              <div style={{ fontSize: 10.5, color: 'var(--c-text-muted)', marginTop: 2 }}>
                Liste anonymisée des intentions · 14 items
              </div>
            </div>
            <I.chevronRight size={14} color="var(--c-text-muted)" />
          </div>
        </div>

        <div style={{ padding: '0 14px', display: 'flex', flexDirection: 'column', gap: 8 }}>
          {INTENTIONS.map((it, i) => (
            <article key={i} className="surface" style={{ padding: 14 }}>
              <div
                style={{
                  display: 'flex',
                  gap: 6,
                  marginBottom: 8,
                  alignItems: 'center',
                  flexWrap: 'wrap',
                }}
              >
                <span className="chip outline" style={{ fontSize: 9.5 }}>
                  {it.type}
                </span>
                <ParishChip slug={it.p} small />
                {it.anon ? (
                  <span
                    className="chip"
                    style={{
                      background: 'var(--c-bg-2)',
                      color: 'var(--c-text-muted)',
                      fontSize: 9.5,
                    }}
                  >
                    <I.lock size={9} /> anon.
                  </span>
                ) : null}
              </div>
              <blockquote
                style={{
                  fontSize: 13,
                  fontStyle: 'italic',
                  lineHeight: 1.5,
                  color: 'var(--c-text)',
                  margin: 0,
                }}
              >
                {it.t}
              </blockquote>
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  marginTop: 10,
                  alignItems: 'center',
                }}
              >
                <span style={{ fontSize: 10.5, color: 'var(--c-text-muted)' }}>
                  — {it.by} · {it.time}
                </span>
                <div style={{ display: 'flex', gap: 4 }}>
                  <button
                    type="button"
                    style={{
                      height: 32,
                      padding: '0 12px',
                      borderRadius: 9999,
                      background: 'var(--c-primary)',
                      color: '#F4EFE7',
                      border: 'none',
                      fontSize: 10.5,
                      fontWeight: 600,
                      letterSpacing: 0.04,
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 5,
                      fontFamily: 'inherit',
                      cursor: 'pointer',
                    }}
                  >
                    <I.candle size={12} /> Prier pour
                  </button>
                  <button
                    type="button"
                    aria-label="Actions"
                    style={{
                      width: 32,
                      height: 32,
                      borderRadius: 999,
                      background: 'var(--c-surface)',
                      border: '1px solid var(--c-border)',
                      display: 'grid',
                      placeItems: 'center',
                      color: 'var(--c-text-muted)',
                    }}
                  >
                    <I.kebab size={13} />
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>

        <div style={{ height: 24 }} />
      </div>

      <CNavbar active="contenu" role="pretre" badge={{ contenu: 3 }} />
    </CFrame>
  )
}
