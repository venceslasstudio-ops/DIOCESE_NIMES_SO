import { ChevronRight, FileText, Flame, Lock, MoreVertical } from 'lucide-react'
import { CTopBar } from '@/components/shell/c-top-bar'
import { getIntentions, getIntentionsCount } from '@/lib/data/get-intentions'
import { formatTimeCompactFr } from '@/lib/utils/format-date'

export const dynamic = 'force-dynamic'

export default async function IntentionsPage() {
  const [items, counts] = await Promise.all([
    getIntentions({ statut: 'pending', limit: 50 }),
    getIntentionsCount(),
  ])
  const subtitle = `${String(counts.pending)} reçue${counts.pending === 1 ? '' : 's'} · ${String(counts.approved)} priée${counts.approved === 1 ? '' : 's'} · ${String(counts.rejected)} décliné${counts.rejected === 1 ? '' : 's'}`
  return (
    <>
      <CTopBar
        back
        title="Intentions de prière"
        subtitle={subtitle}
        action={
          <button
            aria-label="Imprimer"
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
            <FileText size={15} />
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
          <span className="chip dark">À traiter · {counts.pending}</span>
          <span className="chip outline">Approuvées · {counts.approved}</span>
          <span className="chip outline">Refusées · {counts.rejected}</span>
        </div>

        <div style={{ padding: '0 14px 14px' }}>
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
              <FileText size={16} />
            </div>
            <div style={{ flex: 1 }}>
              <div style={{ fontSize: 12.5, fontWeight: 600 }}>Imprimer pour la messe</div>
              <div style={{ fontSize: 10.5, color: 'var(--c-text-muted)', marginTop: 2 }}>
                Liste anonymisée des intentions · {items.length} item{items.length === 1 ? '' : 's'}
              </div>
            </div>
            <ChevronRight size={14} color="var(--c-text-muted)" />
          </div>
        </div>

        {items.length === 0 ? (
          <div
            className="surface"
            style={{
              margin: '0 14px',
              padding: 30,
              textAlign: 'center',
              fontSize: 13,
              color: 'var(--c-text-muted)',
            }}
          >
            Aucune intention de prière en attente.
          </div>
        ) : (
          <div
            style={{
              padding: '0 14px',
              display: 'flex',
              flexDirection: 'column',
              gap: 8,
            }}
          >
            {items.map((it) => (
              <div key={it.id} className="surface" style={{ padding: 14 }}>
                <div
                  style={{
                    display: 'flex',
                    gap: 6,
                    marginBottom: 8,
                    alignItems: 'center',
                    flexWrap: 'wrap',
                  }}
                >
                  {it.flagged && (
                    <span
                      className="chip"
                      style={{
                        background: 'var(--c-warning-bg)',
                        color: 'var(--c-warning)',
                        fontSize: 9.5,
                      }}
                    >
                      Signalée auto
                    </span>
                  )}
                  {it.anonyme && (
                    <span
                      className="chip"
                      style={{
                        background: 'var(--c-bg-2)',
                        color: 'var(--c-text-muted)',
                        fontSize: 9.5,
                      }}
                    >
                      <Lock size={9} /> anon.
                    </span>
                  )}
                </div>
                <div
                  style={{
                    fontSize: 13,
                    fontStyle: 'italic',
                    lineHeight: 1.5,
                    color: 'var(--c-text)',
                  }}
                >
                  « {it.texte} »
                </div>
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    marginTop: 10,
                    alignItems: 'center',
                  }}
                >
                  <span style={{ fontSize: 10.5, color: 'var(--c-text-muted)' }}>
                    — {it.anonyme ? 'Anonyme' : (it.prenom ?? '—')} ·{' '}
                    {formatTimeCompactFr(it.createdAt)}
                  </span>
                  <div style={{ display: 'flex', gap: 4 }}>
                    <button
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
                      }}
                    >
                      <Flame size={12} /> Prier pour
                    </button>
                    <button
                      aria-label="Plus"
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
                      <MoreVertical size={13} />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        <div style={{ height: 24 }} />
      </main>
    </>
  )
}
