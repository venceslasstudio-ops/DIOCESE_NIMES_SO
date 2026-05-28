import Link from 'next/link'
import { Cross, Plus } from 'lucide-react'
import { ParishChip } from '@/components/ui/parish-chip'
import { StatusChip } from '@/components/ui/status-chip'
import { CFab } from '@/components/shell/c-fab'
import { CTopBar } from '@/components/shell/c-top-bar'
import { getCurrentUser } from '@/lib/auth/get-current-user'
import { getDecesList } from '@/lib/data/get-deces'
import { formatDateFr } from '@/lib/utils/format-date'

export const dynamic = 'force-dynamic'

export default async function DecesListPage() {
  const user = await getCurrentUser()
  const isContribOnly = user?.role === 'contributeur'
  const items = await getDecesList({
    paroisseIds: isContribOnly ? user?.paroisseIds : undefined,
    limit: 30,
  })
  return (
    <>
      <CTopBar
        back
        title="Vie sacramentelle"
        subtitle={`Décès · ${String(items.length)} récent${items.length === 1 ? '' : 's'}`}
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
          <span className="chip dark">Décès · {items.length}</span>
          <span className="chip outline">Mariages</span>
          <span className="chip outline">Baptêmes</span>
          <span className="chip outline">Confirmations</span>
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
            Aucun décès enregistré.
            <br />
            <Link
              href="/vie-paroissiale/deces/nouveau"
              style={{
                color: 'var(--c-primary)',
                fontWeight: 600,
                marginTop: 8,
                display: 'inline-block',
              }}
            >
              Annoncer le premier →
            </Link>
          </div>
        ) : (
          <div
            style={{
              padding: '8px 14px 24px',
              display: 'flex',
              flexDirection: 'column',
              gap: 8,
            }}
          >
            {items.map((it) => (
              <div
                key={it.id}
                className="surface"
                style={{ padding: 12, display: 'flex', gap: 12 }}
              >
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
                      {it.nomPrincipal}
                    </span>
                    <StatusChip status={it.statut} />
                  </div>
                  <div style={{ fontSize: 11, color: 'var(--c-text-muted)', marginTop: 4 }}>
                    {it.dateEvenement
                      ? formatDateFr(it.dateEvenement, 'EEE d MMM yyyy')
                      : 'À planifier'}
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
                    {it.paroisseSlug && <ParishChip slug={it.paroisseSlug} small short />}
                    {!it.consentementPublication && (
                      <span
                        className="chip"
                        style={{
                          background: 'var(--c-bg-2)',
                          color: 'var(--c-text-muted)',
                          fontSize: 9.5,
                        }}
                      >
                        sans consentement
                      </span>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </main>

      <CFab label="Annoncer un décès" href="/vie-paroissiale/deces/nouveau" />
    </>
  )
}
