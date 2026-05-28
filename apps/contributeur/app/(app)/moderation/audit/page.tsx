import type { ReactNode } from 'react'
import { Download, FileEdit, Megaphone, Search, X } from 'lucide-react'
import { CTopBar } from '@/components/shell/c-top-bar'
import { getAuditLog, type AuditEntry } from '@/lib/data/get-moderation'
import { formatDateFr, formatTimeCompactFr } from '@/lib/utils/format-date'

export const dynamic = 'force-dynamic'

function iconForAction(action: string): { icon: ReactNode; color: string } {
  if (/delete/i.test(action) || /reject/i.test(action))
    return { icon: <X size={12} />, color: 'var(--c-warning)' }
  if (/publish/i.test(action) || /create/i.test(action))
    return { icon: <Megaphone size={12} />, color: 'var(--c-sage)' }
  return { icon: <FileEdit size={12} />, color: 'var(--c-primary)' }
}

function describeAction(e: AuditEntry): string {
  const target = e.targetType.replace(/[-_]/g, ' ')
  const verbs: Record<string, string> = {
    publish: 'a publié',
    create: 'a créé',
    update: 'a modifié',
    delete: 'a supprimé',
    reject: 'a refusé',
    archive: 'a archivé',
  }
  const v = Object.entries(verbs).find(([k]) => e.action.includes(k))?.[1] ?? `a ${e.action}`
  return `${v} ${target}`
}

function dayLabel(iso: string): string {
  const d = new Date(iso)
  const now = new Date()
  const sameDay = d.toDateString() === now.toDateString()
  if (sameDay) return "Aujourd'hui"
  const y = new Date(now)
  y.setDate(now.getDate() - 1)
  if (d.toDateString() === y.toDateString()) return 'Hier'
  return formatDateFr(d, 'EEE d MMMM')
}

export default async function AuditLogPage() {
  const entries = await getAuditLog(80)
  return (
    <>
      <CTopBar
        back
        title="Journal d'audit"
        subtitle={`${String(entries.length)} entrée${entries.length === 1 ? '' : 's'} récente${entries.length === 1 ? '' : 's'}`}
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

        {entries.length === 0 ? (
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
            Aucune transition récente.
          </div>
        ) : (
          <div style={{ padding: '8px 16px' }}>
            {entries.map((e, i, arr) => {
              const prevDay = i > 0 ? dayLabel(arr[i - 1].createdAt) : ''
              const day = dayLabel(e.createdAt)
              const { icon, color } = iconForAction(e.action)
              return (
                <div key={e.id}>
                  {prevDay !== day && (
                    <div
                      className="micro"
                      style={{ color: 'var(--c-text-muted)', margin: '10px 0 8px' }}
                    >
                      {day}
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
                          background: `color-mix(in srgb, ${color} 12%, transparent)`,
                          color,
                          display: 'grid',
                          placeItems: 'center',
                        }}
                      >
                        {icon}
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
                        <strong>Utilisateur #{e.userId.slice(0, 8)}</strong>{' '}
                        <span style={{ color: 'var(--c-text-muted)' }}>{describeAction(e)}</span>
                      </div>
                      <div
                        style={{
                          fontSize: 11,
                          color: 'var(--c-text-muted)',
                          marginTop: 3,
                          fontStyle: 'italic',
                        }}
                      >
                        cible #{e.targetId}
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
                      {formatTimeCompactFr(e.createdAt)}
                    </span>
                  </div>
                </div>
              )
            })}
          </div>
        )}

        <div style={{ height: 20 }} />
      </main>
    </>
  )
}
