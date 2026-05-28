import Link from 'next/link'
import { Clock, Eye, Headphones, Plus, Type } from 'lucide-react'
import { CTopBar } from '@/components/shell/c-top-bar'
import { getCurrentUser } from '@/lib/auth/get-current-user'
import { getHomelies } from '@/lib/data/get-homelies'
import { formatDateFr } from '@/lib/utils/format-date'

export const dynamic = 'force-dynamic'

export default async function HomeliesPage() {
  const user = await getCurrentUser()
  const isContribOnly = user?.role === 'contributeur'
  const items = await getHomelies({
    paroisseIds: isContribOnly ? user?.paroisseIds : undefined,
    limit: 30,
  })

  return (
    <>
      <CTopBar
        back
        title="Homélies & pensées"
        subtitle={`${String(items.length)} publiée${items.length === 1 ? '' : 's'}`}
        action={
          <button
            aria-label="Nouvelle homélie"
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
          <span className="chip dark">Homélies · {items.length}</span>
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
            Aucune homélie publiée pour le moment.
          </div>
        ) : (
          <>
            <div
              className="micro"
              style={{ color: 'var(--c-text-muted)', padding: '8px 16px 6px' }}
            >
              Publiées récemment
            </div>
            <div
              style={{
                padding: '0 14px',
                display: 'flex',
                flexDirection: 'column',
                gap: 8,
              }}
            >
              {items.map((h) => (
                <Link
                  key={h.id}
                  href={h.slug ? `/contenu/homelies/${h.slug}` : '/contenu/homelies'}
                  style={{ textDecoration: 'none', color: 'inherit' }}
                >
                  <div className="surface" style={{ padding: 12 }}>
                    <div
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'flex-start',
                        marginBottom: 4,
                      }}
                    >
                      <span
                        style={{
                          fontFamily: 'var(--ff-display)',
                          fontSize: 14,
                          fontWeight: 500,
                          lineHeight: 1.25,
                        }}
                      >
                        {h.titre}
                      </span>
                      {h.hasAudio ? (
                        <Headphones size={13} color="var(--c-or)" />
                      ) : (
                        <Type size={13} color="var(--c-primary)" />
                      )}
                    </div>
                    <div style={{ fontSize: 10.5, color: 'var(--c-text-muted)' }}>
                      {h.pretre} · {formatDateFr(h.date, 'd MMM yyyy')} · {h.paroisseNom}
                    </div>
                    <div
                      style={{
                        display: 'flex',
                        gap: 10,
                        marginTop: 6,
                        fontSize: 10,
                        color: 'var(--c-text-muted)',
                      }}
                    >
                      <span style={{ display: 'inline-flex', gap: 3, alignItems: 'center' }}>
                        <Eye size={10} />—
                      </span>
                      {h.hasAudio && (
                        <span style={{ display: 'inline-flex', gap: 3, alignItems: 'center' }}>
                          <Clock size={10} />
                          audio dispo
                        </span>
                      )}
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          </>
        )}

        <div style={{ height: 24 }} />
      </main>
    </>
  )
}
