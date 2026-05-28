import type { Metadata } from 'next'
import Link from 'next/link'
import { getLecturesDuJour, isAelfFallback } from '../../lib/aelf/get-lectures'
import { Wordmark } from '../../components/design-system/primitives'

export const dynamic = 'force-dynamic'

export const metadata: Metadata = {
  title: 'Prier — Nîmes Sud-Ouest',
  description: 'Lectures du jour, saint du jour et homélies des paroisses de Nîmes Sud-Ouest.',
}

function getParisToday(): { date: Date; dateStr: string } {
  const fmt = new Intl.DateTimeFormat('en-US', {
    timeZone: 'Europe/Paris',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  })
  const parts = fmt.formatToParts(new Date())
  const year = parts.find((p) => p.type === 'year')?.value ?? '2026'
  const month = parts.find((p) => p.type === 'month')?.value ?? '01'
  const day = parts.find((p) => p.type === 'day')?.value ?? '01'
  return {
    date: new Date(Number(year), Number(month) - 1, Number(day)),
    dateStr: `${year}-${month}-${day}`,
  }
}

function formatLongDate(d: Date): string {
  return d.toLocaleDateString('fr-FR', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  })
}

const COULEURS_LITURGIQUES: Record<string, { label: string; bg: string; fg: string }> = {
  vert: { label: 'Temps ordinaire', bg: '#5e8b6f', fg: '#fff' },
  blanc: { label: 'Solennité / fête', bg: '#fbfaf4', fg: '#1b221c' },
  rouge: { label: 'Martyre', bg: '#b14b4b', fg: '#fff' },
  violet: { label: 'Avent / Carême', bg: '#6c5da8', fg: '#fff' },
  rose: { label: 'Joie', bg: '#e3a4b3', fg: '#1b221c' },
  noir: { label: 'Deuil', bg: '#1b221c', fg: '#fff' },
  or: { label: 'Solennité', bg: '#c99a4d', fg: '#fff' },
}

export default async function PrierPage() {
  const { date, dateStr } = getParisToday()
  const lectures = await getLecturesDuJour(dateStr).catch(() => ({
    fallbackIframeUrl: `https://www.aelf.org/${dateStr}/romain/messe`,
  }))

  const isFallback = isAelfFallback(lectures)
  const info = !isFallback ? lectures.informations : null
  const couleurKey = (info?.couleur ?? 'vert').toLowerCase()
  const couleur = COULEURS_LITURGIQUES[couleurKey] ?? COULEURS_LITURGIQUES.vert
  const fete = info?.fete ?? info?.jour_liturgique_nom ?? null
  const tempsLiturgique = info?.temps_liturgique ?? null

  // Première messe / lectures (en général une seule "messe" du jour)
  const premiereMesse = !isFallback ? lectures.messes?.[0] : null
  const lecturesArr = premiereMesse?.lectures ?? []

  return (
    <div className="par-page">
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: 10,
          padding: '8px 0 4px',
        }}
      >
        <Wordmark />
        <span style={{ marginLeft: 'auto' }} className="micro">
          Prier
        </span>
      </div>

      <h1 className="sr-only">Prier aujourd&apos;hui</h1>

      {/* Hero liturgique */}
      <section
        aria-label="Date liturgique"
        style={{
          marginTop: 10,
          padding: 16,
          background: couleur.bg,
          color: couleur.fg,
          borderRadius: 'var(--r-5)',
          border: '1px solid var(--c-border)',
        }}
      >
        <div className="micro" style={{ color: couleur.fg, opacity: 0.85, marginBottom: 4 }}>
          {tempsLiturgique ?? "Aujourd'hui"}
        </div>
        <div
          style={{
            fontFamily: 'var(--ff-display)',
            fontSize: 22,
            fontWeight: 600,
            lineHeight: 1.15,
            letterSpacing: '-0.02em',
          }}
        >
          {fete ?? formatLongDate(date)}
        </div>
        {fete ? (
          <div style={{ fontSize: 13, opacity: 0.85, marginTop: 4, textTransform: 'capitalize' }}>
            {formatLongDate(date)}
          </div>
        ) : null}
      </section>

      {/* Lectures du jour */}
      <h2 className="par-section-title">Lectures du jour</h2>
      <div className="par-section">
        {isFallback ? (
          <p style={{ fontSize: 14, color: 'var(--c-text-muted)', marginBottom: 12 }}>
            Les lectures sont disponibles sur AELF :
            <br />
            <a
              href={lectures.fallbackIframeUrl}
              target="_blank"
              rel="noopener noreferrer"
              style={{ color: 'var(--c-primary)', textDecoration: 'underline' }}
            >
              Voir sur aelf.org
            </a>
          </p>
        ) : lecturesArr.length === 0 ? (
          <p style={{ fontSize: 14, color: 'var(--c-text-muted)' }}>
            Pas de lectures disponibles pour cette date.
          </p>
        ) : (
          <div className="par-list">
            {lecturesArr.map((l, i) => (
              <article key={i} className="par-card">
                <div className="meta">
                  {(l.type ?? 'Lecture').toUpperCase()}
                  {l.ref ? ` · ${l.ref}` : ''}
                </div>
                <div className="title">{l.titre || `Lecture ${i + 1}`}</div>
                {l.intro_lue ? (
                  <div
                    style={{
                      fontSize: 13,
                      color: 'var(--c-text-muted)',
                      fontStyle: 'italic',
                      marginBottom: 8,
                    }}
                  >
                    {l.intro_lue}
                  </div>
                ) : null}
                {l.contenu ? (
                  <div
                    style={{
                      fontSize: 14,
                      lineHeight: 1.6,
                      color: 'var(--c-text-secondary)',
                      // Le contenu AELF est du HTML inlined ; ici on l'affiche brut.
                    }}
                    // eslint-disable-next-line react/no-danger
                    dangerouslySetInnerHTML={{ __html: l.contenu }}
                  />
                ) : null}
              </article>
            ))}
          </div>
        )}
      </div>

      {/* CTAs : homélies + intentions */}
      <div style={{ padding: '4px 16px 16px', display: 'flex', flexDirection: 'column', gap: 10 }}>
        <Link href="/prier/homelies" className="btn btn-secondary btn-block">
          Écouter les homélies
        </Link>
        <Link href="/prier/intentions" className="btn btn-primary btn-block">
          Confier une intention de prière
        </Link>
      </div>
    </div>
  )
}
