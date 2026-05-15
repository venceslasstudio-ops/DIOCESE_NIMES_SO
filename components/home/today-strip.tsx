import Link from 'next/link'
import { AelfClient } from '../../lib/aelf/client'
import { format } from 'date-fns'

const aelfClient = new AelfClient()

interface TodayLiturgicalStripProps {
  intention: { texte: string; anonyme?: boolean | null; prenom?: string | null } | null
}

export async function TodayLiturgicalStrip({ intention }: TodayLiturgicalStripProps) {
  const today = format(new Date(), 'yyyy-MM-dd')
  const aelfData = await aelfClient.getLecturesDuJour(today).catch(() => null)

  const informations = aelfData && 'informations' in aelfData ? aelfData.informations : null
  const messes =
    aelfData && 'messes' in aelfData && Array.isArray(aelfData.messes) ? aelfData.messes : []
  const firstEvangile = messes
    .flatMap((m) => m.lectures)
    .find(
      (l) => l.type.toLowerCase().includes('évangile') || l.type.toLowerCase().includes('evangile'),
    )
  const firstLecture = firstEvangile ?? messes[0]?.lectures[0] ?? null

  const saint = informations?.fete ?? informations?.jour_liturgique_nom ?? null

  // Extract a short gospel citation + reference
  const lectureRef = firstLecture?.ref ?? null
  const lectureBody = firstLecture?.verset_evangile
    ? `« ${firstLecture.verset_evangile} »`
    : firstLecture?.contenu
      ? `« ${firstLecture.contenu.slice(0, 100).trim()}… »`
      : null

  const intentionAuteur = intention?.anonyme || !intention?.prenom ? 'Anonyme' : intention.prenom

  return (
    <section aria-label="Aujourd'hui">
      {/* Section heading */}
      <div
        style={{
          display: 'flex',
          alignItems: 'baseline',
          justifyContent: 'space-between',
          padding: '20px 16px 8px',
        }}
      >
        <span
          style={{
            fontFamily: 'var(--ff-ui)',
            fontSize: 11,
            fontWeight: 600,
            letterSpacing: '0.06em',
            textTransform: 'uppercase',
            color: 'var(--c-text-muted)',
          }}
        >
          Aujourd&apos;hui
        </span>
      </div>

      {/* Horizontal scrollable row */}
      <div
        style={{
          display: 'flex',
          gap: 10,
          padding: '0 16px 4px',
          overflowX: 'auto',
          scrollbarWidth: 'none',
        }}
        className="[&::-webkit-scrollbar]:hidden"
      >
        {/* ── Card 1 : Intention du jour ── */}
        <div
          style={{
            flex: '0 0 220px',
            padding: 14,
            borderRadius: 'var(--r-3)',
            background: 'var(--c-or-soft)',
            border: '1px solid var(--c-border)',
          }}
        >
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              marginBottom: 8,
            }}
          >
            <span
              style={{ fontSize: 10, fontWeight: 600, letterSpacing: 0.12, color: 'var(--c-or)' }}
            >
              BOUGIE
            </span>
            <svg
              width="18"
              height="18"
              viewBox="0 0 24 24"
              fill="none"
              stroke="var(--c-or)"
              strokeWidth="1.6"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M12 2c-.8 1.5-2 2.5-2 4a2 2 0 0 0 4 0c0-1.5-1.2-2.5-2-4z" />
              <rect x="9" y="9" width="6" height="11" rx="1" />
              <path d="M9 14h6" />
            </svg>
          </div>
          <div
            style={{
              fontFamily: 'var(--ff-display)',
              fontSize: 16,
              fontWeight: 500,
              lineHeight: 1.2,
            }}
          >
            Intention du jour
          </div>
          <p
            style={{
              fontSize: 12.5,
              color: 'var(--c-text-secondary)',
              marginTop: 6,
              lineHeight: 1.4,
              fontStyle: 'italic',
            }}
          >
            {intention
              ? intention.texte.length > 80
                ? `${intention.texte.slice(0, 80)}…`
                : intention.texte
              : 'Aucune intention aujourd’hui.'}
          </p>
          <div style={{ fontSize: 10.5, color: 'var(--c-text-muted)', marginTop: 8 }}>
            — {intention ? intentionAuteur : ''}
          </div>
        </div>

        {/* ── Card 2 : Saint du jour ── */}
        <Link href="/prier" style={{ flex: '0 0 220px', textDecoration: 'none', color: 'inherit' }}>
          <div
            style={{
              height: '100%',
              padding: 14,
              borderRadius: 'var(--r-3)',
              background: 'var(--c-bleu-soft)',
              border: '1px solid var(--c-border)',
            }}
          >
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                marginBottom: 8,
              }}
            >
              <span
                style={{
                  fontSize: 10,
                  fontWeight: 600,
                  letterSpacing: 0.12,
                  color: 'var(--c-bleu)',
                }}
              >
                FÊTE
              </span>
              <svg
                width="18"
                height="18"
                viewBox="0 0 24 24"
                fill="none"
                stroke="var(--c-bleu)"
                strokeWidth="1.6"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M12 3l2.5 6 6.5.5-5 4.5 1.5 6.5L12 17l-5.5 3.5L8 14 3 9.5 9.5 9z" />
              </svg>
            </div>
            <div
              style={{
                fontFamily: 'var(--ff-display)',
                fontSize: 16,
                fontWeight: 500,
                lineHeight: 1.2,
              }}
            >
              Saint du jour
            </div>
            <p
              style={{
                fontSize: 12.5,
                color: 'var(--c-text-secondary)',
                marginTop: 6,
                lineHeight: 1.4,
              }}
            >
              {saint ?? 'Informations liturgiques indisponibles'}
            </p>
          </div>
        </Link>

        {/* ── Card 3 : Lectures ── */}
        <Link href="/prier" style={{ flex: '0 0 220px', textDecoration: 'none', color: 'inherit' }}>
          <div
            style={{
              height: '100%',
              padding: 14,
              borderRadius: 'var(--r-3)',
              background: 'var(--c-neutral-100)',
              border: '1px solid var(--c-border)',
            }}
          >
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                marginBottom: 8,
              }}
            >
              <span
                style={{
                  fontSize: 10,
                  fontWeight: 600,
                  letterSpacing: 0.12,
                  color: 'var(--c-secondary)',
                }}
              >
                AELF
              </span>
              <svg
                width="18"
                height="18"
                viewBox="0 0 24 24"
                fill="none"
                stroke="var(--c-secondary)"
                strokeWidth="1.6"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M4 4h7a3 3 0 0 1 3 3v14a2 2 0 0 0-2-2H4z" />
                <path d="M20 4h-7a3 3 0 0 0-3 3v14a2 2 0 0 1 2-2h8z" />
              </svg>
            </div>
            <div
              style={{
                fontFamily: 'var(--ff-display)',
                fontSize: 16,
                fontWeight: 500,
                lineHeight: 1.2,
              }}
            >
              Lectures
            </div>
            <p
              style={{
                fontSize: 12.5,
                color: 'var(--c-text-secondary)',
                marginTop: 6,
                lineHeight: 1.4,
              }}
            >
              {lectureBody ?? 'Lire les lectures du jour →'}
            </p>
            {lectureRef ? (
              <div style={{ fontSize: 10.5, color: 'var(--c-text-muted)', marginTop: 8 }}>
                — {lectureRef}
              </div>
            ) : null}
          </div>
        </Link>
      </div>
    </section>
  )
}
