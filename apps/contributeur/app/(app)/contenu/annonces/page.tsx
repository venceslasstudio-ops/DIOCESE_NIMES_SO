import Link from 'next/link'
import { Eye, Filter, Heart, MoreVertical, Search } from 'lucide-react'
import { ParishChip } from '@/components/ui/parish-chip'
import { StatusChip } from '@/components/ui/status-chip'
import { CFab } from '@/components/shell/c-fab'
import { CTopBar } from '@/components/shell/c-top-bar'
import { getCurrentUser } from '@/lib/auth/get-current-user'
import { getAnnoncesForRole, getAnnoncesCounts } from '@/lib/data/get-annonces'
import { formatTimeCompactFr } from '@/lib/utils/format-date'

export const dynamic = 'force-dynamic'

export default async function AnnoncesListPage() {
  const user = await getCurrentUser()
  const role = user?.role ?? 'contributeur'
  const paroisseIds = user?.paroisseIds ?? []
  const [items, counts] = await Promise.all([
    getAnnoncesForRole({ role, paroisseIds, limit: 50 }),
    getAnnoncesCounts({ role, paroisseIds }),
  ])

  return (
    <>
      <CTopBar
        back
        title="Annonces"
        subtitle={`${String(counts.total)} publications · ${String(counts.pending)} en attente`}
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
          <span className="chip dark">Toutes · {counts.total}</span>
          {counts.pending > 0 && (
            <span
              className="chip outline"
              style={{
                background: 'var(--c-warning-bg)',
                color: 'var(--c-warning)',
                borderColor: 'transparent',
              }}
            >
              À valider · {counts.pending}
            </span>
          )}
          {counts.draft > 0 && <span className="chip outline">Brouillons · {counts.draft}</span>}
          {counts.scheduled > 0 && (
            <span className="chip outline">Programmées · {counts.scheduled}</span>
          )}
          {counts.archived > 0 && (
            <span className="chip outline">Archivées · {counts.archived}</span>
          )}
        </div>

        <div
          style={{
            padding: '8px 14px 0',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
          }}
        >
          <span style={{ fontSize: 11, color: 'var(--c-text-muted)' }}>
            {items.length} résultat{items.length === 1 ? '' : 's'}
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
          {items.length === 0 ? (
            <div
              className="surface"
              style={{
                padding: 30,
                textAlign: 'center',
                fontSize: 13,
                color: 'var(--c-text-muted)',
              }}
            >
              Aucune annonce pour l&apos;instant.
              <br />
              <Link
                href="/contenu/annonces/nouvelle"
                style={{
                  color: 'var(--c-primary)',
                  fontWeight: 600,
                  marginTop: 8,
                  display: 'inline-block',
                }}
              >
                Créer la première →
              </Link>
            </div>
          ) : (
            items.map((it) => {
              const color = it.paroisseCouleur
              return (
                <Link
                  key={it.id}
                  href={`/contenu/annonces/${String(it.id)}`}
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
                          background: it.photoUrl
                            ? `center / cover no-repeat url(${it.photoUrl})`
                            : `repeating-linear-gradient(135deg, color-mix(in srgb, ${color} 14%, transparent), color-mix(in srgb, ${color} 14%, transparent) 6px, transparent 6px, transparent 12px), color-mix(in srgb, ${color} 7%, transparent)`,
                          display: 'grid',
                          placeItems: 'center',
                        }}
                      >
                        {!it.photoUrl && (
                          <span
                            style={{
                              fontFamily: 'var(--ff-mono)',
                              fontSize: 8,
                              fontWeight: 600,
                              color,
                              padding: '1px 4px',
                              background: 'rgba(255,255,255,0.85)',
                              borderRadius: 3,
                              textTransform: 'uppercase',
                              letterSpacing: 0.4,
                            }}
                          >
                            IMG
                          </span>
                        )}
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
                          <StatusChip status={it.statut} />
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
                          {it.titre}
                        </div>
                        <div
                          style={{
                            display: 'flex',
                            gap: 6,
                            alignItems: 'center',
                            flexWrap: 'wrap',
                          }}
                        >
                          {it.paroisseSlug ? (
                            <ParishChip slug={it.paroisseSlug} small short />
                          ) : (
                            <span style={{ fontSize: 10, color: 'var(--c-text-muted)' }}>
                              5 paroisses
                            </span>
                          )}
                          <span style={{ fontSize: 10, color: 'var(--c-text-mute2)' }}>·</span>
                          <span style={{ fontSize: 10, color: 'var(--c-text-muted)' }}>
                            {it.auteurNom} · {formatTimeCompactFr(it.publishedAt ?? it.updatedAt)}
                          </span>
                        </div>
                        {it.extrait && it.statut === 'published' && (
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
                              <Eye size={11} /> —
                            </span>
                            <span style={{ display: 'inline-flex', gap: 3, alignItems: 'center' }}>
                              <Heart size={11} /> —
                            </span>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                </Link>
              )
            })
          )}
        </div>
      </main>

      <CFab label="Annoncer" href="/contenu/annonces/nouvelle" />
    </>
  )
}
