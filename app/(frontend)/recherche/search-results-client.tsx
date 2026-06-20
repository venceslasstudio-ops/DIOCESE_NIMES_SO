'use client'

import Link from 'next/link'
import { useCallback, useEffect, useRef, useState } from 'react'

import type { SearchHit } from '@/lib/search/provider'
import type { SearchFiltersState } from '@/hooks/use-search-filters'
import { useSearchFilters } from '@/hooks/use-search-filters'

interface ApiResponse {
  hits: SearchHit[]
  totalHits: number
  processingTimeMs: number
  query: string
  degraded?: boolean
  error?: string
}

const PERIOD_TO_SINCE: Record<string, number> = {
  '7d': Math.floor(Date.now() / 1000) - 7 * 86400,
  '30d': Math.floor(Date.now() / 1000) - 30 * 86400,
  '6m': Math.floor(Date.now() / 1000) - 180 * 86400,
}

const PAGE_SIZE = 20

const INDEX_LABELS: Record<string, string> = {
  annonces: 'Annonce',
  homelies: 'Homélie',
  evenements: 'Événement',
  groupes: 'Groupe',
  demarches: 'Démarche',
}

const INDEX_COLORS: Record<string, string> = {
  annonces: 'var(--p-nde)',
  homelies: 'var(--p-bethleem)',
  evenements: 'var(--p-caissargues)',
  groupes: 'var(--p-stpierre)',
  demarches: 'var(--c-bleu)',
}

/** Split query by spaces, highlight each token in title */
function highlightTitle(title: string, query: string): React.ReactNode {
  if (!query.trim()) return title
  const tokens = query.trim().split(/\s+/).filter(Boolean)
  if (tokens.length === 0) return title

  // Build a regex alternation for all tokens, case-insensitive
  const escaped = tokens.map((t) => t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'))
  const re = new RegExp(`(${escaped.join('|')})`, 'gi')

  const parts = title.split(re)
  return (
    <>
      {parts.map((part, i) =>
        re.test(part) ? (
          <em
            key={i}
            style={{ background: 'var(--c-or-soft)', padding: '0 3px', fontStyle: 'normal' }}
          >
            {part}
          </em>
        ) : (
          part
        ),
      )}
    </>
  )
}

function buildSearchUrl(filters: SearchFiltersState, offset: number): string {
  const params = new URLSearchParams()
  if (filters.q) params.set('q', filters.q)
  if (filters.paroisse) params.set('paroisse', filters.paroisse)
  if (filters.type) params.set('indexes', filters.type)
  const since = filters.period ? PERIOD_TO_SINCE[filters.period] : undefined
  if (since) params.set('since', String(since))
  params.set('limit', String(PAGE_SIZE))
  params.set('offset', String(offset))
  return `/api/search?${params.toString()}`
}

const SENSITIVE_RE = /obs[eè]ques|d[eé]c[eè]s|enterrement|fun[eé]railles|deuil|mort/i

/** Carte épinglée veille obsèques — affichée dès que la requête touche au deuil,
 * quel que soit l'état de l'index (persona Karim, P0). */
function PinnedObsequesCard() {
  return (
    <Link
      href="/veille-obseques"
      style={{
        display: 'block',
        marginBottom: 14,
        padding: '16px 18px',
        borderRadius: 'var(--r-4)',
        background: 'var(--c-primary)',
        color: '#fff',
        textDecoration: 'none',
        boxShadow: 'var(--sh-3)',
      }}
    >
      <div
        style={{
          fontSize: 12,
          fontWeight: 600,
          letterSpacing: '0.05em',
          opacity: 0.85,
          textTransform: 'uppercase',
        }}
      >
        En cas de décès
      </div>
      <div style={{ fontSize: 18, fontWeight: 700, marginTop: 4, letterSpacing: '-0.02em' }}>
        Un prêtre vous répond 24 h/24 · 06 08 93 81 07
      </div>
      <div style={{ fontSize: 13.5, marginTop: 6, opacity: 0.9 }}>
        Veille obsèques : démarches immédiates, célébration, accompagnement →
      </div>
    </Link>
  )
}

export function SearchResultsClient() {
  const { filters, setFilters: _setFilters } = useSearchFilters()
  const [hits, setHits] = useState<SearchHit[]>([])
  const [totalHits, setTotalHits] = useState(0)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [, setDegraded] = useState(false)
  const [offset, setOffset] = useState(0)
  const abortRef = useRef<AbortController | null>(null)

  const fetchResults = useCallback(
    async (currentFilters: SearchFiltersState, currentOffset: number, append: boolean) => {
      if (!currentFilters.q || currentFilters.q.length < 1) {
        setHits([])
        setTotalHits(0)
        return
      }

      abortRef.current?.abort()
      const controller = new AbortController()
      abortRef.current = controller

      setLoading(true)
      setError(null)

      try {
        const res = await fetch(buildSearchUrl(currentFilters, currentOffset), {
          signal: controller.signal,
        })

        if (!res.ok) {
          const json: unknown = await res.json()
          const data = json as ApiResponse
          throw new Error(data.error ?? 'Erreur inconnue')
        }

        const json: unknown = await res.json()
        const data = json as ApiResponse
        setDegraded(data.degraded ?? false)
        setTotalHits(data.totalHits)
        setHits((prev) => (append ? [...prev, ...data.hits] : data.hits))
      } catch (err) {
        if ((err as Error).name === 'AbortError') return
        setError('La recherche est temporairement indisponible. Réessayez dans quelques instants.')
      } finally {
        setLoading(false)
      }
    },
    [],
  )

  useEffect(() => {
    setOffset(0)
    setHits([])
    void fetchResults(filters, 0, false)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filters.q, filters.paroisse, filters.type, filters.period, filters.sort])

  const handleLoadMore = useCallback(() => {
    const nextOffset = offset + PAGE_SIZE
    setOffset(nextOffset)
    void fetchResults(filters, nextOffset, true)
  }, [filters, offset, fetchResults])

  const hasMore = hits.length < totalHits
  const q = filters.q ?? ''

  return (
    <section aria-label="Résultats de recherche">
      {q && SENSITIVE_RE.test(q) ? <PinnedObsequesCard /> : null}
      {/* Le mode dégradé reste silencieux côté visiteur (jargon anxiogène) */}

      {/* Result count */}
      {!loading && totalHits > 0 && q ? (
        <div style={{ fontSize: 12, color: 'var(--c-text-muted)', marginBottom: 8 }}>
          {totalHits} résultat{totalHits > 1 ? 's' : ''} pour{' '}
          <strong style={{ color: 'var(--c-text)' }}>{q}</strong>
        </div>
      ) : null}

      {error ? (
        <p
          role="alert"
          style={{ color: 'var(--c-urgent)', textAlign: 'center', padding: '32px 0', fontSize: 13 }}
        >
          {error}
        </p>
      ) : !loading && hits.length === 0 && q ? (
        <div
          style={{
            padding: '48px 24px',
            textAlign: 'center',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            gap: 12,
          }}
        >
          <span
            aria-hidden="true"
            style={{
              fontFamily: 'var(--ff-display)',
              fontSize: 48,
              lineHeight: 1,
              color: 'var(--c-text-muted)',
              opacity: 0.35,
            }}
          >
            ?
          </span>
          <p
            style={{
              fontFamily: 'var(--ff-display)',
              fontSize: 17,
              lineHeight: 1.4,
              color: 'var(--c-text)',
              margin: 0,
              maxWidth: '32ch',
            }}
          >
            Rien trouvé pour « {q} ».
          </p>
          <p style={{ fontSize: 13, color: 'var(--c-text-muted)', margin: 0, lineHeight: 1.5 }}>
            Essayez sans accent ou avec un mot plus court.
          </p>
        </div>
      ) : !loading && hits.length === 0 && !q ? (
        <div
          style={{
            padding: '64px 24px 48px',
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
              opacity: 0.4,
            }}
          >
            ✠
          </span>
          <p
            style={{
              fontFamily: 'var(--ff-display)',
              fontWeight: 600,
              letterSpacing: '-0.02em',
              fontSize: 18,
              lineHeight: 1.4,
              color: 'var(--c-text)',
              margin: 0,
              maxWidth: '36ch',
              textWrap: 'balance',
            }}
          >
            Que cherchez-vous aujourd&apos;hui ?
          </p>
          <p
            style={{
              fontSize: 13,
              color: 'var(--c-text-muted)',
              margin: 0,
              maxWidth: '40ch',
              lineHeight: 1.55,
            }}
          >
            Annonces, homélies, événements, groupes, membres de l&apos;équipe. Tapez un mot.
          </p>
          {/* Suggestions actionnables — un empty state propose (persona 24 ans) */}
          <div
            style={{
              display: 'flex',
              flexWrap: 'wrap',
              justifyContent: 'center',
              gap: 8,
              marginTop: 6,
            }}
          >
            {['Horaires des messes', 'Baptême', 'Chorale', 'Scouts', 'Obsèques'].map((sug) => (
              <Link
                key={sug}
                href={`/recherche?q=${encodeURIComponent(sug)}`}
                className="pill"
                style={{ textDecoration: 'none', fontSize: 13.5, padding: '8px 14px' }}
              >
                {sug}
              </Link>
            ))}
          </div>
        </div>
      ) : (
        <div>
          {hits.map((hit) => {
            const label = INDEX_LABELS[hit.indexName] ?? hit.indexName
            const col = INDEX_COLORS[hit.indexName] ?? 'var(--c-secondary)'
            const date = new Date(hit.publishedAt * 1000).toLocaleDateString('fr-FR', {
              day: 'numeric',
              month: 'long',
              year: 'numeric',
            })
            const meta = [hit.paroisseSlug, date].filter(Boolean).join(' · ')

            return (
              <a
                key={`${hit.indexName}-${hit.id}`}
                href={hit.url}
                style={{
                  display: 'block',
                  padding: '14px 0',
                  borderBottom: '0.5px solid var(--c-divider)',
                  textDecoration: 'none',
                  color: 'inherit',
                }}
                aria-label={`${label} : ${hit.title}`}
              >
                {/* Badge type */}
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 6 }}>
                  <span
                    className="badge"
                    style={{
                      background: `color-mix(in srgb, ${col} 14%, transparent)`,
                      color: col,
                    }}
                  >
                    {label}
                  </span>
                </div>
                {/* Title with highlight */}
                <div style={{ fontSize: 14.5, fontWeight: 500, lineHeight: 1.35 }}>
                  {highlightTitle(hit.title, q)}
                </div>
                {/* Meta */}
                {meta ? (
                  <div style={{ fontSize: 11.5, color: 'var(--c-text-muted)', marginTop: 5 }}>
                    {meta}
                  </div>
                ) : null}
              </a>
            )
          })}
        </div>
      )}

      {loading ? (
        <div
          aria-busy="true"
          style={{ display: 'flex', justifyContent: 'center', padding: '32px 0' }}
        >
          <span className="sr-only">Chargement…</span>
          <div
            style={{
              width: 24,
              height: 24,
              borderRadius: '50%',
              border: '2px solid var(--c-secondary)',
              borderTopColor: 'transparent',
              animation: 'spin 0.8s linear infinite',
            }}
          />
        </div>
      ) : null}

      {!loading && hasMore ? (
        <div style={{ display: 'flex', justifyContent: 'center', marginTop: 16 }}>
          <button
            type="button"
            onClick={handleLoadMore}
            className="btn btn-secondary"
            style={{ padding: '8px 24px', minHeight: 0, fontSize: 13 }}
          >
            Charger plus de résultats
          </button>
        </div>
      ) : null}
    </section>
  )
}
