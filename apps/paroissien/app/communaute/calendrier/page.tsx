import type { Metadata } from 'next'
import Link from 'next/link'
import { getEvenementsRange } from '../../../lib/data/get-evenements'
import { getAllParoisses } from '../../../lib/data/get-paroisses'
import { IconChevLeft, IconMapPin } from '../../../components/design-system/primitives'

export const dynamic = 'force-dynamic'

export const metadata: Metadata = {
  title: 'Calendrier — Nîmes Sud-Ouest',
  description: 'Événements à venir dans les paroisses de Nîmes Sud-Ouest.',
}

interface Props {
  searchParams: Promise<Record<string, string | string[] | undefined>>
}

const VALID_SLUGS = new Set([
  'bethleem',
  'notre-dame-des-enfants',
  'caissargues',
  'saint-pierre',
  'saint-cesaire',
])

function formatRange(startIso: string, endIso: string | null): string {
  const s = new Date(startIso)
  if (!endIso) {
    return s.toLocaleString('fr-FR', {
      weekday: 'short',
      day: 'numeric',
      month: 'short',
      hour: '2-digit',
      minute: '2-digit',
    })
  }
  const e = new Date(endIso)
  const sameDay = s.toDateString() === e.toDateString()
  const dateStr = s.toLocaleDateString('fr-FR', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
  })
  const sTime = s.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })
  const eTime = e.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })
  if (sameDay) return `${dateStr} · ${sTime} – ${eTime}`
  const endDateStr = e.toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' })
  return `${dateStr} ${sTime} → ${endDateStr} ${eTime}`
}

function startOfMonth(d: Date): Date {
  return new Date(d.getFullYear(), d.getMonth(), 1)
}
function endOfMonth(d: Date): Date {
  return new Date(d.getFullYear(), d.getMonth() + 1, 0, 23, 59, 59)
}

export default async function CalendrierPage({ searchParams }: Props) {
  const params = await searchParams
  const paroisseSlug =
    typeof params.paroisse === 'string' && VALID_SLUGS.has(params.paroisse) ? params.paroisse : null

  const paroisses = await getAllParoisses().catch(() => [])
  const paroisseById = new Map(paroisses.map((p) => [p.id, p]))
  const paroisseFiltree = paroisseSlug ? paroisses.find((p) => p.slug === paroisseSlug) : null

  // Fenêtre : du début du mois courant à fin du mois suivant.
  const now = new Date()
  const from = startOfMonth(now)
  const to = endOfMonth(new Date(now.getFullYear(), now.getMonth() + 1, 1))

  const events = await getEvenementsRange(from.toISOString(), to.toISOString()).catch(
    () => [] as Awaited<ReturnType<typeof getEvenementsRange>>,
  )
  const filtered = paroisseFiltree
    ? events.filter((e) => e.paroisseIds.includes(paroisseFiltree.id))
    : events

  // Group by day (YYYY-MM-DD).
  const byDay = new Map<string, typeof filtered>()
  for (const e of filtered) {
    const key = new Date(e.dateDebut).toISOString().slice(0, 10)
    const list = byDay.get(key) ?? []
    list.push(e)
    byDay.set(key, list)
  }

  return (
    <div className="par-page">
      <div style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '8px 0 6px' }}>
        <Link
          href="/communaute"
          aria-label="Retour à la communauté"
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            color: 'var(--c-text-muted)',
            textDecoration: 'none',
            padding: 4,
            marginLeft: -4,
          }}
        >
          <IconChevLeft size={20} />
        </Link>
        <span className="micro">Communauté · Calendrier</span>
      </div>

      <h1 className="par-section-title" style={{ marginTop: 4 }}>
        Calendrier
      </h1>

      {/* Filtres paroisses */}
      <div
        className="parish-bar"
        style={{ position: 'static', borderBottom: 'none', paddingTop: 0 }}
      >
        <Link
          href="/communaute/calendrier"
          className={`parish-pill ${!paroisseSlug ? 'active' : ''}`}
        >
          Toutes
        </Link>
        {paroisses.map((p) => {
          const active = paroisseSlug === p.slug
          return (
            <Link
              key={p.slug}
              href={`/communaute/calendrier?paroisse=${p.slug}`}
              className={`parish-pill ${active ? 'active' : ''}`}
              style={
                active
                  ? { background: p.couleur ?? 'var(--c-secondary)', borderColor: 'transparent' }
                  : undefined
              }
            >
              <span className="dot" style={{ background: p.couleur ?? 'var(--c-primary)' }} />
              {p.nomCourt ?? p.nom}
            </Link>
          )
        })}
      </div>

      {/* Agenda groupé par jour */}
      <div className="par-section" style={{ marginTop: 14 }}>
        {filtered.length === 0 ? (
          <div className="par-empty">Aucun événement programmé pour cette période.</div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
            {[...byDay.entries()]
              .sort(([a], [b]) => a.localeCompare(b))
              .map(([dayKey, evs]) => {
                const d = new Date(dayKey)
                const dayLabel = d.toLocaleDateString('fr-FR', {
                  weekday: 'long',
                  day: 'numeric',
                  month: 'long',
                })
                return (
                  <section key={dayKey}>
                    <div
                      className="micro"
                      style={{ color: 'var(--c-text-muted)', marginBottom: 6, paddingLeft: 2 }}
                    >
                      {dayLabel}
                    </div>
                    <div className="par-list">
                      {evs.map((e) => {
                        const par = e.paroisseIds
                          .map((id) => paroisseById.get(id))
                          .filter((x): x is NonNullable<typeof x> => Boolean(x))
                        const c = par[0]?.couleur ?? 'var(--c-primary)'
                        return (
                          <article key={e.id} className="par-card">
                            <div className="meta" style={{ color: c }}>
                              {par.map((p) => p.nomCourt ?? p.nom).join(' · ') ||
                                'Ensemble paroissial'}
                            </div>
                            <div className="title">{e.titre}</div>
                            <div
                              style={{
                                fontSize: 13,
                                color: 'var(--c-text-muted)',
                                marginTop: 4,
                              }}
                            >
                              {formatRange(e.dateDebut, e.dateFin)}
                            </div>
                            {e.lieu ? (
                              <div
                                style={{
                                  display: 'inline-flex',
                                  alignItems: 'center',
                                  gap: 4,
                                  marginTop: 6,
                                  fontSize: 12,
                                  color: 'var(--c-text-muted)',
                                }}
                              >
                                <IconMapPin size={13} />
                                {e.lieu}
                              </div>
                            ) : null}
                          </article>
                        )
                      })}
                    </div>
                  </section>
                )
              })}
          </div>
        )}
      </div>
    </div>
  )
}
