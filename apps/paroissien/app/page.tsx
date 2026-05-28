import type { Metadata } from 'next'
import Link from 'next/link'

import { getAllParoisses } from '../lib/data/get-paroisses'
import { getBranding } from '../lib/data/get-branding'
import { getSetting } from '../lib/data/get-settings'
import { ParishSelector } from '../components/parish-selector/parish-selector'
import { SiteFooter } from '../components/footer/site-footer'
import {
  Wordmark,
  IconSearch,
  IconCandle,
  IconPeople,
  IconDoor,
  IconChevRight,
} from '../components/design-system/primitives'

export const dynamic = 'force-dynamic'

const VALID_SLUGS = new Set([
  'bethleem',
  'notre-dame-des-enfants',
  'caissargues',
  'saint-pierre',
  'saint-cesaire',
])

interface HomePageProps {
  searchParams: Promise<Record<string, string | string[] | undefined>>
}

export async function generateMetadata(): Promise<Metadata> {
  const branding = await getBranding().catch(() => null)
  return {
    title: `${branding?.appName ?? 'Paroisses Nîmes Sud-Ouest'} — actualités, messes et vie communautaire`,
    description:
      branding?.metaDescription ??
      'Vie des paroisses Nîmes Sud-Ouest : prochaines messes, annonces, événements.',
  }
}

export default async function HomePage({ searchParams }: HomePageProps) {
  const params = await searchParams
  const rawSlug = typeof params.paroisse === 'string' ? params.paroisse : undefined

  const [paroisses, settings] = await Promise.all([
    getAllParoisses().catch(() => []),
    getSetting().catch(() => null),
  ])

  const defaultSlug = settings?.defaultParishSlug ?? 'bethleem'
  const activeSlug =
    rawSlug && VALID_SLUGS.has(rawSlug)
      ? rawSlug
      : VALID_SLUGS.has(defaultSlug)
        ? defaultSlug
        : 'bethleem'

  const paroisse = paroisses.find((p) => p.slug === activeSlug)
  const couleur = paroisse?.couleur ?? 'var(--p-bethleem)'

  return (
    <>
      <h1 className="sr-only">Paroisses Nîmes Sud-Ouest</h1>

      {/* ── Header canvas (wordmark + search) ── */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: '12px 16px 4px',
        }}
      >
        <Wordmark />
        <Link
          href="/recherche"
          aria-label="Rechercher"
          style={{
            width: 36,
            height: 36,
            borderRadius: 18,
            background: 'var(--c-neutral-100)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            color: 'var(--c-text-secondary)',
            textDecoration: 'none',
          }}
        >
          <IconSearch size={18} color="var(--c-text-secondary)" />
        </Link>
      </div>

      {/* ── Selector de paroisse ── */}
      <ParishSelector paroisses={paroisses} activeSlug={activeSlug} />

      {/* ── Hero paroisse ── */}
      {paroisse ? (
        <section
          aria-label={`Paroisse ${paroisse.nom}`}
          style={{
            position: 'relative',
            padding: 20,
            marginTop: 12,
            background: `linear-gradient(180deg, color-mix(in srgb, ${couleur} 25%, transparent) 0%, transparent 80%)`,
            borderRadius: 'var(--r-5)',
            marginLeft: 16,
            marginRight: 16,
            border: '1px solid var(--c-border)',
          }}
        >
          <span
            className="pill"
            style={{ background: 'var(--c-surface)', color: couleur, borderColor: 'transparent' }}
          >
            <span className="dot" style={{ background: couleur }} />
            {paroisse.nomCourt ?? paroisse.nom}
          </span>
          <h2
            style={{
              fontFamily: 'var(--ff-display)',
              fontSize: 26,
              fontWeight: 600,
              margin: '10px 0 4px',
              lineHeight: 1.1,
              color: 'var(--c-text)',
            }}
          >
            Paroisse {paroisse.nom}
          </h2>
          {paroisse.adresse ? (
            <div style={{ fontSize: 13, color: 'var(--c-text-muted)' }}>{paroisse.adresse}</div>
          ) : null}
          <div style={{ marginTop: 12 }}>
            <Link
              href={`/paroisses/${paroisse.slug}`}
              className="btn btn-primary"
              style={{ background: couleur }}
              aria-label={`Voir la page de la paroisse ${paroisse.nom}`}
            >
              Voir la paroisse
            </Link>
          </div>
        </section>
      ) : null}

      {/* ── Explorer ── */}
      <section style={{ marginTop: 28 }} aria-label="Explorer les rubriques">
        <div style={{ padding: '0 16px 8px' }}>
          <span className="micro">Explorer</span>
        </div>
        <div
          style={{
            padding: '0 16px 24px',
            display: 'grid',
            gridTemplateColumns: '1fr 1fr 1fr',
            gap: 8,
          }}
        >
          <ExploreTile
            href="/prier"
            label="Prier"
            icon={<IconCandle size={22} color="var(--c-violet)" />}
            color="var(--c-violet)"
            bg="var(--c-violet-soft)"
          />
          <ExploreTile
            href="/communaute"
            label="Communauté"
            icon={<IconPeople size={22} color="var(--c-secondary)" />}
            color="var(--c-secondary)"
            bg="var(--c-neutral-100)"
          />
          <ExploreTile
            href="/demarches"
            label="Démarches"
            icon={<IconDoor size={22} color="var(--c-diocese-orange)" />}
            color="var(--c-diocese-orange)"
            bg="var(--c-diocese-orange-soft)"
          />
        </div>
      </section>

      <SiteFooter settings={settings} />
    </>
  )
}

function ExploreTile({
  href,
  label,
  icon,
  color,
  bg,
}: {
  href: string
  label: string
  icon: React.ReactNode
  color: string
  bg: string
}) {
  return (
    <Link
      href={href}
      style={{ textDecoration: 'none', color: 'inherit' }}
      aria-label={`Aller à la rubrique ${label}`}
    >
      <div
        style={{
          padding: 14,
          borderRadius: 'var(--r-3)',
          background: bg,
          border: '1px solid var(--c-border)',
          minHeight: 96,
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
        }}
      >
        {icon}
        <div>
          <div style={{ fontSize: 13, fontWeight: 600, color }}>{label}</div>
          <IconChevRight size={14} color={color} style={{ marginTop: 4 }} />
        </div>
      </div>
    </Link>
  )
}
