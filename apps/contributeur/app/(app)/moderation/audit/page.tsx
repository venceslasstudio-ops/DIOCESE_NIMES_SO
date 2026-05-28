import {
  Download,
  Megaphone,
  RefreshCw,
  Search,
  Settings,
  Trash2,
  TriangleAlert,
  Upload,
  X,
} from 'lucide-react'
import type { ReactNode } from 'react'
import { CTopBar } from '@/components/shell/c-top-bar'

export const dynamic = 'force-dynamic'

type Entry = {
  t: string
  d: string
  who: string
  what: string
  target: string
  ico: ReactNode
  c: string
}

const ENTRIES: Entry[] = [
  {
    t: '10:42',
    d: "Aujourd'hui",
    who: 'Modérateur · S. Auriol',
    what: 'a supprimé un commentaire',
    target: 'Sur « Campagne Carême »',
    ico: <Trash2 size={12} />,
    c: 'var(--c-warning)',
  },
  {
    t: '10:38',
    d: "Aujourd'hui",
    who: 'Modérateur · S. Auriol',
    what: 'a averti',
    target: 'François Penot',
    ico: <TriangleAlert size={12} />,
    c: 'var(--c-or)',
  },
  {
    t: '09:21',
    d: "Aujourd'hui",
    who: 'Prêtre · P. Olivier M.',
    what: 'a publié',
    target: '« Pèlerinage de Lourdes »',
    ico: <Megaphone size={12} />,
    c: 'var(--c-sage)',
  },
  {
    t: '08:14',
    d: "Aujourd'hui",
    who: 'Super-admin · Y. Vidal',
    what: 'a modifié les paramètres push',
    target: 'Notifications globales',
    ico: <Settings size={12} />,
    c: 'var(--c-tertiary-2)',
  },
  {
    t: '22:18',
    d: 'Hier',
    who: 'Prêtre · P. Marc D.',
    what: 'a refusé un brouillon',
    target: '« Repas partagé » (Claire R.)',
    ico: <X size={12} />,
    c: 'var(--c-warning)',
  },
  {
    t: '20:02',
    d: 'Hier',
    who: 'Système',
    what: 'a synchronisé',
    target: '12 événements → WordPress diocèse',
    ico: <RefreshCw size={12} />,
    c: 'var(--c-text-muted)',
  },
  {
    t: '16:45',
    d: 'Hier',
    who: 'Contributeur · C. Roux',
    what: 'a envoyé pour validation',
    target: '« Kermesse 2026 »',
    ico: <Upload size={12} />,
    c: 'var(--c-primary)',
  },
]

export default function AuditLogPage() {
  return (
    <>
      <CTopBar
        back
        title="Journal d'audit"
        subtitle="3 425 entrées · 30 derniers jours"
        action={
          <button
            aria-label="Exporter"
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
            <Download size={15} />
          </button>
        }
      />

      <main className="contrib-scroll" style={{ paddingBottom: 110 }}>
        <div style={{ padding: '4px 14px 10px' }}>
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
              placeholder="Recherche : action, utilisateur, cible…"
            />
          </div>
        </div>

        <div
          style={{
            padding: '0 14px 8px',
            display: 'flex',
            gap: 6,
            overflowX: 'auto',
            scrollbarWidth: 'none',
          }}
        >
          <span className="chip dark">Toutes</span>
          <span className="chip outline">Publications</span>
          <span className="chip outline">Modération</span>
          <span className="chip outline">Suppressions</span>
          <span className="chip outline">Comptes</span>
          <span className="chip outline">Configuration</span>
        </div>

        <div
          style={{
            padding: '0 14px 8px',
            display: 'flex',
            gap: 6,
            overflowX: 'auto',
            scrollbarWidth: 'none',
            fontSize: 10,
          }}
        >
          <span className="chip outline" style={{ fontSize: 9.5 }}>
            Toute personne
          </span>
          <span className="chip outline" style={{ fontSize: 9.5 }}>
            Période : 7 j
          </span>
          <span className="chip outline" style={{ fontSize: 9.5 }}>
            Toute paroisse
          </span>
        </div>

        <div style={{ padding: '8px 16px' }}>
          {ENTRIES.map((e, i, arr) => (
            <div key={i}>
              {(i === 0 || arr[i - 1].d !== e.d) && (
                <div
                  className="micro"
                  style={{ color: 'var(--c-text-muted)', margin: '10px 0 8px' }}
                >
                  {e.d}
                </div>
              )}
              <div style={{ display: 'flex', gap: 11, padding: '8px 0' }}>
                <div
                  style={{
                    width: 30,
                    flexShrink: 0,
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                  }}
                >
                  <div
                    style={{
                      width: 26,
                      height: 26,
                      borderRadius: 8,
                      background: `color-mix(in srgb, ${e.c} 12%, transparent)`,
                      color: e.c,
                      display: 'grid',
                      placeItems: 'center',
                    }}
                  >
                    {e.ico}
                  </div>
                  <div
                    style={{
                      flex: 1,
                      width: 1,
                      background: 'var(--c-border)',
                      marginTop: 4,
                    }}
                  />
                </div>
                <div style={{ flex: 1, paddingBottom: 8 }}>
                  <div style={{ fontSize: 12.5, lineHeight: 1.35 }}>
                    <strong>{e.who}</strong>{' '}
                    <span style={{ color: 'var(--c-text-muted)' }}>{e.what}</span>
                  </div>
                  <div
                    style={{
                      fontSize: 11,
                      color: 'var(--c-text-muted)',
                      marginTop: 3,
                      fontStyle: 'italic',
                    }}
                  >
                    {e.target}
                  </div>
                </div>
                <span
                  style={{
                    fontSize: 10,
                    color: 'var(--c-text-mute2)',
                    fontFamily: 'var(--ff-mono)',
                    whiteSpace: 'nowrap',
                  }}
                >
                  {e.t}
                </span>
              </div>
            </div>
          ))}
        </div>

        <div style={{ height: 20 }} />
      </main>
    </>
  )
}
