import type { Metadata } from 'next'
import Link from 'next/link'
import { getAllAnnonces } from '../../../lib/data/get-annonces'
import { getAllParoisses } from '../../../lib/data/get-paroisses'
import { IconChevLeft } from '../../../components/design-system/primitives'

export const dynamic = 'force-dynamic'

export const metadata: Metadata = {
  title: 'Annonces — Nîmes Sud-Ouest',
  description: 'Annonces des paroisses de Nîmes Sud-Ouest.',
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

function formatDate(iso: string | null): string {
  if (!iso) return ''
  try {
    return new Date(iso).toLocaleDateString('fr-FR', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    })
  } catch {
    return ''
  }
}

export default async function AnnoncesPage({ searchParams }: Props) {
  const params = await searchParams
  const paroisseSlug =
    typeof params.paroisse === 'string' && VALID_SLUGS.has(params.paroisse) ? params.paroisse : null

  const paroisses = await getAllParoisses().catch(() => [])
  const paroisseById = new Map(paroisses.map((p) => [p.id, p]))
  const paroisseFiltree = paroisseSlug ? paroisses.find((p) => p.slug === paroisseSlug) : null

  const annonces = await getAllAnnonces(paroisseFiltree?.id ?? null).catch(() => [])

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
        <span className="micro">Communauté · Annonces</span>
      </div>

      <h1 className="par-section-title" style={{ marginTop: 4 }}>
        Annonces
      </h1>

      <div
        className="parish-bar"
        style={{ position: 'static', borderBottom: 'none', paddingTop: 0 }}
      >
        <Link
          href="/communaute/annonces"
          className={`parish-pill ${!paroisseSlug ? 'active' : ''}`}
        >
          Toutes
        </Link>
        {paroisses.map((p) => {
          const active = paroisseSlug === p.slug
          return (
            <Link
              key={p.slug}
              href={`/communaute/annonces?paroisse=${p.slug}`}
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

      <div className="par-section" style={{ marginTop: 14 }}>
        {annonces.length === 0 ? (
          <div className="par-empty">Aucune annonce publiée pour l&apos;instant.</div>
        ) : (
          <div className="par-list">
            {annonces.map((a) => {
              const par = a.paroisseId ? paroisseById.get(a.paroisseId) : null
              const c = par?.couleur ?? 'var(--c-primary)'
              return (
                <Link key={a.id} href={`/communaute/annonces/${a.slug}`} className="par-card">
                  <div className="meta" style={{ color: c }}>
                    {par?.nomCourt ?? par?.nom ?? 'Ensemble paroissial'} ·{' '}
                    {formatDate(a.publishedAt ?? a.updatedAt)}
                  </div>
                  <div className="title">{a.titre}</div>
                  {a.extrait ? (
                    <div className="excerpt" style={{ marginTop: 4 }}>
                      {a.extrait}
                    </div>
                  ) : null}
                </Link>
              )
            })}
          </div>
        )}
      </div>
    </div>
  )
}
