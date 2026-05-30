import type { Metadata } from 'next'
import Link from 'next/link'
import { Suspense } from 'react'
import { z } from 'zod'

import { VieParoisseCard } from '../../../components/vie-paroisse/vie-paroisse-card'
import { VieParoisseTypeFilters } from '../../../components/vie-paroisse/vie-paroisse-type-filters'
import {
  getPaginatedVieParoisse,
  type VieParoisseItem,
} from '../../../lib/vie-paroisse/get-vie-paroisse'
import { getNomAffiche } from '../../../lib/vie-paroisse/nom-affiche'
import { buildPageMetadata } from '../../../lib/seo/build-page-metadata'
import { JsonLd } from '../../../components/seo/json-ld'

export const dynamic = 'force-dynamic'

// ─── validation ───────────────────────────────────────────────────────────────

const typeSchema = z.enum(['deces', 'mariage', 'bapteme']).optional()
const paroisseSchema = z
  .enum(['bethleem', 'notre-dame-des-enfants', 'caissargues', 'saint-pierre', 'saint-cesaire'])
  .optional()

interface PageProps {
  searchParams: Promise<{ type?: string; paroisse?: string; cursor?: string }>
}

// ─── metadata ────────────────────────────────────────────────────────────────

export async function generateMetadata({ searchParams }: PageProps): Promise<Metadata> {
  const params = await searchParams
  const hasFilter = Boolean(params.type ?? params.paroisse)
  return {
    ...buildPageMetadata({
      title: 'Vie de la Paroisse — Nîmes Sud-Ouest',
      description: 'Décès, mariages et baptêmes de nos paroisses.',
      canonical: '/vie-paroisse',
      type: 'website',
      siteName: 'Paroisses Nîmes Sud-Ouest',
      locale: 'fr_FR',
    }),
    robots: hasFilter ? 'noindex, follow' : 'index, follow',
  }
}

// ─── helpers ──────────────────────────────────────────────────────────────────

function startOfWeek(date: Date): Date {
  const d = new Date(date)
  const day = d.getDay() // 0=dim
  const diff = d.getDate() - day + (day === 0 ? -6 : 1) // lundi
  d.setDate(diff)
  d.setHours(0, 0, 0, 0)
  return d
}

function endOfWeek(date: Date): Date {
  const start = startOfWeek(date)
  const end = new Date(start)
  end.setDate(start.getDate() + 6)
  end.setHours(23, 59, 59, 999)
  return end
}

function groupByWeekAndMonth(
  docs: VieParoisseItem[],
  now: Date,
): { thisWeek: VieParoisseItem[]; rest: VieParoisseItem[] } {
  const weekStart = startOfWeek(now)
  const weekEnd = endOfWeek(now)
  const thisWeek: VieParoisseItem[] = []
  const rest: VieParoisseItem[] = []
  for (const doc of docs) {
    const d = new Date(doc.dateEvenement)
    if (d >= weekStart && d <= weekEnd) {
      thisWeek.push(doc)
    } else {
      rest.push(doc)
    }
  }
  return { thisWeek, rest }
}

function formatMonthLabel(now: Date): string {
  return now.toLocaleDateString('fr-FR', { month: 'long', year: 'numeric' })
}

/** Compute display name for a VieParoisseItem, applying RGPD anonymisation. */
function computeDisplayName(item: VieParoisseItem): string {
  const consenti = item.consentementPublication ?? false
  const nom = getNomAffiche(item.nomPrincipal, consenti)
  if (item.type === 'mariage') {
    const nom2 = item.nomSecondaire ? getNomAffiche(item.nomSecondaire, consenti) : null
    return nom2 ? `${nom} & ${nom2}` : nom
  }
  return nom
}

// ─── AppBar — server component (no back button in Next.js header, uses link) ──

function VieParoisseAppBar() {
  return (
    <div
      style={{
        display: 'flex',
        alignItems: 'center',
        gap: 12,
        padding: '8px 12px 12px',
        minHeight: 52,
      }}
      role="banner"
    >
      {/* Back button */}
      <Link
        href="/"
        aria-label="Retour à l'accueil"
        style={{
          width: 36,
          height: 36,
          borderRadius: 18,
          border: 'none',
          background: 'transparent',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          color: 'var(--c-text)',
          textDecoration: 'none',
          flexShrink: 0,
        }}
      >
        <svg
          width={22}
          height={22}
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth={1.6}
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <path d="m15 6-6 6 6 6" />
        </svg>
      </Link>

      <div style={{ flex: 1, minWidth: 0 }}>
        <h1
          style={{
            fontFamily: 'var(--ff-display)',
            fontSize: 18,
            fontWeight: 600,
            lineHeight: 1.2,
            color: 'var(--c-text)',
            margin: 0,
          }}
        >
          Vie de la paroisse
        </h1>
      </div>
    </div>
  )
}

// ─── SectionHead ──────────────────────────────────────────────────────────────

function SectionHead({ children }: { children: React.ReactNode }) {
  return (
    <div style={{ padding: '28px 16px 10px' }}>
      <h2
        style={{
          fontFamily: 'var(--ff-display)',
          fontSize: 22,
          fontWeight: 500,
          lineHeight: 1.2,
          letterSpacing: '-0.015em',
          color: 'var(--c-text)',
          margin: 0,
        }}
      >
        {children}
      </h2>
    </div>
  )
}

// ─── card list ────────────────────────────────────────────────────────────────

function CardList({ items, showParoisse }: { items: VieParoisseItem[]; showParoisse: boolean }) {
  return (
    <div style={{ padding: '0 16px' }}>
      {items.map((item) => (
        <VieParoisseCard
          key={item.id}
          item={item}
          displayName={computeDisplayName(item)}
          showParoisse={showParoisse}
        />
      ))}
    </div>
  )
}

// ─── empty state ─────────────────────────────────────────────────────────────

function EmptyState() {
  return (
    <div
      style={{
        padding: '48px 24px',
        textAlign: 'center',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        gap: 14,
      }}
    >
      <span
        aria-hidden="true"
        style={{
          fontFamily: 'var(--ff-display)',
          fontSize: 48,
          lineHeight: 1,
          color: 'var(--c-or)',
          opacity: 0.35,
        }}
      >
        ✠
      </span>
      <p
        style={{
          fontFamily: 'var(--ff-display)',
          fontStyle: 'italic',
          fontSize: 17,
          lineHeight: 1.4,
          color: 'var(--c-text)',
          margin: 0,
          maxWidth: '32ch',
        }}
      >
        Rien à signaler ces jours-ci.
      </p>
      <p
        style={{
          fontSize: 13,
          color: 'var(--c-text-muted)',
          margin: 0,
          maxWidth: '38ch',
          lineHeight: 1.5,
        }}
      >
        Les baptêmes, mariages et obsèques annoncés par les familles apparaîtront ici.
      </p>
    </div>
  )
}

// ─── page ────────────────────────────────────────────────────────────────────

export default async function VieParoissePage({ searchParams }: PageProps) {
  const params = await searchParams

  const type = typeSchema.safeParse(params.type).success ? params.type : undefined
  const paroisse = paroisseSchema.safeParse(params.paroisse).success ? params.paroisse : undefined
  const cursor = typeof params.cursor === 'string' ? params.cursor : undefined

  const { docs, nextCursor, hasMore } = await getPaginatedVieParoisse({
    paroisseSlug: paroisse ?? null,
    type: type ?? null,
    cursor: cursor ?? null,
    limit: 20,
  }).catch(() => ({ docs: [], nextCursor: null, hasMore: false }))

  const jsonLd = buildJsonLd(docs)

  const nextParams = new URLSearchParams()
  if (type) nextParams.set('type', type)
  if (paroisse) nextParams.set('paroisse', paroisse)
  if (nextCursor) nextParams.set('cursor', nextCursor)

  const now = new Date()
  const { thisWeek, rest } = groupByWeekAndMonth(docs, now)
  const monthLabel = formatMonthLabel(now)
  const showParoisse = !paroisse

  return (
    <>
      <JsonLd data={jsonLd} />

      <div style={{ paddingBottom: 90 }}>
        {/* AppBar */}
        <VieParoisseAppBar />

        {/* Type filter chips */}
        <Suspense fallback={<div style={{ height: 56 }} />}>
          <VieParoisseTypeFilters currentType={type ?? null} />
        </Suspense>

        {docs.length === 0 ? (
          <EmptyState />
        ) : (
          <>
            {/* Cette semaine */}
            {thisWeek.length > 0 ? (
              <>
                <SectionHead>Cette semaine</SectionHead>
                <CardList items={thisWeek} showParoisse={showParoisse} />
              </>
            ) : null}

            {/* Current month (rest of items) */}
            {rest.length > 0 ? (
              <>
                <SectionHead>
                  {monthLabel.charAt(0).toUpperCase() + monthLabel.slice(1)}
                </SectionHead>
                <CardList items={rest} showParoisse={showParoisse} />
              </>
            ) : null}

            {/* If no week items and no rest but has docs (edge case) */}
            {thisWeek.length === 0 && rest.length === 0 && docs.length > 0 ? (
              <>
                <SectionHead>
                  {monthLabel.charAt(0).toUpperCase() + monthLabel.slice(1)}
                </SectionHead>
                <CardList items={docs} showParoisse={showParoisse} />
              </>
            ) : null}
          </>
        )}

        {/* Pagination */}
        {hasMore && nextCursor ? (
          <div style={{ padding: '16px 16px 0', display: 'flex', justifyContent: 'center' }}>
            <Link
              href={`/vie-paroisse?${nextParams.toString()}`}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                minHeight: 44,
                padding: '10px 24px',
                borderRadius: 'var(--r-pill)',
                border: '1px solid var(--c-border)',
                background: 'var(--c-surface)',
                color: 'var(--c-text-secondary)',
                fontSize: 14,
                fontWeight: 500,
                textDecoration: 'none',
              }}
            >
              Charger plus
            </Link>
          </div>
        ) : null}

        {/* Privacy notice */}
        <p
          style={{
            margin: '24px 16px 0',
            fontSize: 11,
            color: 'var(--c-text-faint)',
            lineHeight: 1.5,
          }}
        >
          Ces informations sont publiées avec le consentement des familles.{' '}
          <Link
            href="/politique-de-confidentialite"
            style={{ color: 'inherit', textDecoration: 'underline', textUnderlineOffset: 2 }}
          >
            Politique de confidentialité
          </Link>
        </p>
      </div>
    </>
  )
}

// ─── JSON-LD ──────────────────────────────────────────────────────────────────

function buildJsonLd(docs: VieParoisseItem[]) {
  const consenti = (item: VieParoisseItem) => item.consentementPublication ?? false

  const items = docs.slice(0, 20).map((item, index) => {
    const nom = getNomAffiche(item.nomPrincipal, consenti(item))
    const nomAffiche =
      item.type === 'mariage' && item.nomSecondaire
        ? `${nom} et ${getNomAffiche(item.nomSecondaire, consenti(item))}`
        : nom

    const locationName = item.paroisse.nom

    return {
      '@type': 'ListItem',
      position: index + 1,
      item: {
        '@type': item.type === 'deces' ? 'Event' : 'SocialEvent',
        name: nomAffiche,
        startDate: item.dateEvenement,
        eventStatus: 'https://schema.org/EventScheduled',
        location: { '@type': 'Place', name: locationName },
      },
    }
  })

  return {
    '@context': 'https://schema.org',
    '@type': 'ItemList',
    name: 'Vie de la Paroisse — Nîmes Sud-Ouest',
    numberOfItems: items.length,
    itemListElement: items,
  }
}
