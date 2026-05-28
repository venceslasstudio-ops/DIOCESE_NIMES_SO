import { Avatar } from '@/components/ui/avatar'
import { CTopBar } from '@/components/shell/c-top-bar'
import { getSuspendedUsers } from '@/lib/data/get-moderation'

import { liftSuspensionAction } from './actions'

export const dynamic = 'force-dynamic'

export default async function SuspendusPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>
}) {
  const sp = await searchParams
  const errorParam = typeof sp.error === 'string' ? sp.error : null
  const items = await getSuspendedUsers({ limit: 30 })
  const itemsExpired = await getSuspendedUsers({ includeExpired: true, limit: 30 })
  const expired = itemsExpired.filter(
    (u) => u.suspendedUntil && new Date(u.suspendedUntil).getTime() < Date.now(),
  )

  return (
    <>
      <CTopBar
        back
        title="Comptes suspendus"
        subtitle={`${String(items.length)} actif${items.length === 1 ? '' : 's'} · ${String(expired.length)} historique`}
      />

      <main className="contrib-scroll" style={{ paddingBottom: 110 }}>
        {errorParam && (
          <div
            className="surface"
            style={{
              margin: '4px 14px',
              padding: 12,
              borderLeft: '3px solid var(--c-warning)',
              background: 'var(--c-warning-bg)',
              fontSize: 12,
              color: 'var(--c-warning)',
            }}
            role="alert"
          >
            {errorParam}
          </div>
        )}
        <div
          style={{
            padding: '4px 14px 10px',
            display: 'flex',
            gap: 6,
            overflowX: 'auto',
            scrollbarWidth: 'none',
          }}
        >
          <span className="chip dark">Actifs · {items.length}</span>
          <span className="chip outline">Levés · {expired.length}</span>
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
            Aucun compte actuellement suspendu.
          </div>
        ) : (
          <div
            style={{
              padding: '0 14px 24px',
              display: 'flex',
              flexDirection: 'column',
              gap: 8,
            }}
          >
            {items.map((s) => (
              <div key={s.id} className="surface" style={{ padding: 12 }}>
                <div style={{ display: 'flex', gap: 11 }}>
                  <Avatar name={s.nom} size={40} src={s.photoUrl ?? undefined} />
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                      <span style={{ fontSize: 13, fontWeight: 600 }}>{s.nom}</span>
                      <span
                        className="chip"
                        style={{
                          background: 'var(--c-warning-bg)',
                          color: 'var(--c-warning)',
                          fontSize: 9.5,
                        }}
                      >
                        {s.warningsCount} warning{s.warningsCount === 1 ? '' : 's'}
                      </span>
                    </div>
                    <div style={{ fontSize: 11, color: 'var(--c-text-muted)', marginTop: 3 }}>
                      {s.email ?? 'email manquant'}
                    </div>
                    {s.suspendedUntil && (
                      <div style={{ fontSize: 10.5, color: 'var(--c-warning)', marginTop: 6 }}>
                        Suspendu jusqu&apos;au{' '}
                        {new Date(s.suspendedUntil).toLocaleDateString('fr-FR', {
                          weekday: 'short',
                          day: 'numeric',
                          month: 'short',
                          year: 'numeric',
                        })}
                      </div>
                    )}
                    <div style={{ display: 'flex', gap: 6, marginTop: 10 }}>
                      <form action={liftSuspensionAction}>
                        <input type="hidden" name="userId" value={s.id} />
                        <button
                          type="submit"
                          className="btn btn-secondary"
                          style={{ height: 30, fontSize: 10.5, padding: '0 12px' }}
                        >
                          Lever la suspension
                        </button>
                      </form>
                      <button
                        type="button"
                        className="btn btn-ghost"
                        disabled
                        style={{
                          height: 30,
                          fontSize: 10.5,
                          padding: '0 12px',
                          color: 'var(--c-warning)',
                          opacity: 0.6,
                        }}
                        title="À venir"
                      >
                        Bannir
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </main>
    </>
  )
}
