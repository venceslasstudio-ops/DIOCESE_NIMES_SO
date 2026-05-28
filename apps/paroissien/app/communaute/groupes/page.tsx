import type { Metadata } from 'next'
import Link from 'next/link'
import { getAllGroupes } from '../../../lib/data/get-groupes'
import { getAllParoisses } from '../../../lib/data/get-paroisses'
import { IconChevLeft, IconMail, IconPhone } from '../../../components/design-system/primitives'

export const dynamic = 'force-dynamic'

export const metadata: Metadata = {
  title: 'Groupes — Nîmes Sud-Ouest',
  description: 'Annuaire des groupes et mouvements paroissiaux de Nîmes Sud-Ouest.',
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

const CATEGORIES: Record<string, string> = {
  chorale: 'Chorale',
  catechisme: 'Catéchèse',
  catechese: 'Catéchèse',
  scouts: 'Scouts',
  liturgique: 'Liturgique',
  pastorale: 'Pastorale',
  jeunesse: 'Jeunesse',
  caritatif: 'Caritatif',
  priere: 'Prière',
}

export default async function GroupesPage({ searchParams }: Props) {
  const params = await searchParams
  const paroisseSlug =
    typeof params.paroisse === 'string' && VALID_SLUGS.has(params.paroisse) ? params.paroisse : null

  const paroisses = await getAllParoisses().catch(() => [])
  const paroisseById = new Map(paroisses.map((p) => [p.id, p]))
  const paroisseFiltree = paroisseSlug ? paroisses.find((p) => p.slug === paroisseSlug) : null

  const groupes = await getAllGroupes(paroisseFiltree?.id ?? null).catch(() => [])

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
        <span className="micro">Communauté · Groupes</span>
      </div>

      <h1 className="par-section-title" style={{ marginTop: 4 }}>
        Groupes et mouvements
      </h1>

      <div
        className="parish-bar"
        style={{ position: 'static', borderBottom: 'none', paddingTop: 0 }}
      >
        <Link href="/communaute/groupes" className={`parish-pill ${!paroisseSlug ? 'active' : ''}`}>
          Tous
        </Link>
        {paroisses.map((p) => {
          const active = paroisseSlug === p.slug
          return (
            <Link
              key={p.slug}
              href={`/communaute/groupes?paroisse=${p.slug}`}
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
        {groupes.length === 0 ? (
          <div className="par-empty">Aucun groupe actif pour le moment.</div>
        ) : (
          <div className="par-list">
            {groupes.map((g) => {
              const par = g.paroisseId ? paroisseById.get(g.paroisseId) : null
              const c = par?.couleur ?? 'var(--c-primary)'
              const catLabel = g.categorie
                ? (CATEGORIES[g.categorie.toLowerCase()] ?? g.categorie)
                : null
              return (
                <article key={g.id} className="par-card">
                  <div className="meta" style={{ color: c }}>
                    {par?.nomCourt ?? par?.nom ?? 'Ensemble paroissial'}
                    {catLabel ? ` · ${catLabel}` : ''}
                  </div>
                  <div className="title">{g.nom}</div>
                  {g.responsableNom ? (
                    <div
                      style={{
                        fontSize: 13,
                        color: 'var(--c-text-muted)',
                        marginTop: 6,
                      }}
                    >
                      Responsable : {g.responsableNom}
                    </div>
                  ) : null}
                  <div
                    style={{
                      display: 'flex',
                      gap: 14,
                      marginTop: 10,
                      flexWrap: 'wrap',
                    }}
                  >
                    {g.responsableEmail ? (
                      <a
                        href={`mailto:${g.responsableEmail}`}
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: 5,
                          fontSize: 12,
                          color: 'var(--c-primary)',
                          textDecoration: 'none',
                        }}
                      >
                        <IconMail size={14} />
                        Email
                      </a>
                    ) : null}
                    {g.responsableTelephone ? (
                      <a
                        href={`tel:${g.responsableTelephone}`}
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: 5,
                          fontSize: 12,
                          color: 'var(--c-primary)',
                          textDecoration: 'none',
                        }}
                      >
                        <IconPhone size={14} />
                        {g.responsableTelephone}
                      </a>
                    ) : null}
                  </div>
                </article>
              )
            })}
          </div>
        )}
      </div>
    </div>
  )
}
