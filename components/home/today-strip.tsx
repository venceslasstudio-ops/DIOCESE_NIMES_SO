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

  const saint = informations?.fete ?? informations?.jour_liturgique_nom ?? null
  const lectureRef = firstEvangile?.ref ?? null
  // verset_evangile / contenu arrivent en HTML AELF : on les réduit en texte
  // brut pour la citation (le rendu riche vit sur /prier)
  const rawBody =
    firstEvangile?.verset_evangile ??
    (firstEvangile?.contenu ? `${firstEvangile.contenu.slice(0, 220)}…` : null)
  const lectureBody = rawBody
    ? rawBody
        .replace(/<[^>]+>/g, ' ')
        .replace(/\s+/g, ' ')
        .replace(/^\s*(Alléluia\.\s*)+/i, '')
        .replace(/\s*Alléluia\.\s*…?\s*$/i, '')
        .trim()
        .slice(0, 140)
    : null

  const intentionAuteur = intention?.anonyme || !intention?.prenom ? 'Anonyme' : intention.prenom
  const intentionText = intention?.texte ?? null

  return (
    <section aria-label="Aujourd'hui" style={{ marginTop: 18 }}>
      {/* Section heading — kept as the single eyebrow allowed on this stack */}
      <div
        style={{
          padding: '0 16px 10px',
        }}
      >
        <span
          className="text-label"
          style={{
            fontSize: 11,
            fontWeight: 600,
            letterSpacing: '0.14em',
            textTransform: 'uppercase',
            color: 'var(--c-text-muted)',
          }}
        >
          Aujourd&apos;hui
        </span>
      </div>

      {/* Lead card (intention) takes 1.6fr, saint takes 1fr — varied hierarchy */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'minmax(0, 1.6fr) minmax(0, 1fr)',
          gap: 10,
          padding: '0 16px',
        }}
      >
        {/* ── Lead · Intention du jour ── */}
        <article
          style={{
            padding: '18px 18px 16px',
            borderRadius: 'var(--r-5)',
            background: 'var(--c-or-soft)',
            border: '1px solid color-mix(in srgb, var(--c-or) 22%, transparent)',
            display: 'flex',
            flexDirection: 'column',
            gap: 8,
            position: 'relative',
            overflow: 'hidden',
          }}
        >
          <h3
            style={{
              fontFamily: 'var(--ff-display)',
              fontSize: 20,
              fontWeight: 500,
              lineHeight: 1.15,
              letterSpacing: '-0.015em',
              color: 'var(--c-text)',
              margin: 0,
            }}
          >
            Intention du jour
          </h3>
          {intentionText ? (
            <>
              <p
                style={{
                  fontFamily: 'var(--ff-display)',
                  fontStyle: 'italic',
                  fontSize: 15.5,
                  lineHeight: 1.45,
                  color: 'var(--c-text)',
                  margin: 0,
                  textWrap: 'pretty',
                }}
              >
                «{' '}
                {intentionText.length > 110
                  ? `${intentionText.slice(0, 110).trim()}…`
                  : intentionText}{' '}
                »
              </p>
              <div
                style={{
                  fontSize: 11.5,
                  color: 'var(--c-text-muted)',
                  marginTop: 'auto',
                  paddingTop: 6,
                }}
              >
                Confiée par {intentionAuteur}
              </div>
            </>
          ) : (
            <p
              style={{
                fontFamily: 'var(--ff-display)',
                fontStyle: 'italic',
                fontSize: 14.5,
                lineHeight: 1.45,
                color: 'var(--c-text-muted)',
                margin: 0,
              }}
            >
              Aucune intention partagée aujourd&apos;hui.{' '}
              <Link
                href="/prier/intentions"
                style={{
                  color: 'var(--c-or)',
                  textDecoration: 'underline',
                  textUnderlineOffset: 3,
                }}
              >
                Confier la vôtre
              </Link>
            </p>
          )}
        </article>

        {/* ── Saint du jour · secondary ── */}
        <Link
          href="/prier"
          aria-label={`Saint du jour : ${saint ?? 'voir les lectures'}`}
          style={{ textDecoration: 'none', color: 'inherit' }}
        >
          <article
            style={{
              height: '100%',
              padding: 16,
              borderRadius: 'var(--r-5)',
              background: 'var(--c-bleu-soft)',
              border: '1px solid color-mix(in srgb, var(--c-bleu) 18%, transparent)',
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'space-between',
              gap: 6,
            }}
          >
            <div>
              <div
                style={{
                  fontSize: 11,
                  fontWeight: 500,
                  letterSpacing: '0.04em',
                  color: 'var(--c-bleu)',
                  marginBottom: 4,
                }}
              >
                Saint du jour
              </div>
              <div
                style={{
                  fontFamily: 'var(--ff-display)',
                  fontSize: 17,
                  fontWeight: 500,
                  lineHeight: 1.15,
                  letterSpacing: '-0.01em',
                  color: 'var(--c-text)',
                  textWrap: 'balance',
                }}
              >
                {saint ?? 'À découvrir'}
              </div>
            </div>
            <div
              style={{
                fontSize: 12,
                color: 'var(--c-bleu)',
                marginTop: 'auto',
                display: 'inline-flex',
                alignItems: 'center',
                gap: 4,
              }}
            >
              Voir les lectures →
            </div>
          </article>
        </Link>
      </div>

      {/* ── Évangile du jour — full-width editorial band, not a card ── */}
      {lectureBody ? (
        <Link
          href="/prier"
          aria-label="Lire l'évangile du jour en entier"
          style={{ textDecoration: 'none', color: 'inherit' }}
        >
          <div
            style={{
              margin: '14px 16px 0',
              padding: '20px 4px 18px',
              borderTop: '1px solid var(--c-divider)',
              borderBottom: '1px solid var(--c-divider)',
              display: 'flex',
              flexDirection: 'column',
              gap: 10,
            }}
          >
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'baseline',
              }}
            >
              <span
                style={{
                  fontSize: 11,
                  fontWeight: 500,
                  letterSpacing: '0.04em',
                  color: 'var(--c-text-muted)',
                }}
              >
                Évangile du jour
              </span>
              <span
                style={{
                  fontSize: 12,
                  fontWeight: 500,
                  color: 'var(--c-secondary)',
                }}
              >
                Lire en entier →
              </span>
            </div>
            <blockquote
              style={{
                margin: 0,
                fontFamily: 'var(--ff-display)',
                fontStyle: 'italic',
                fontSize: 18,
                lineHeight: 1.45,
                color: 'var(--c-text)',
                textWrap: 'pretty',
                maxWidth: '60ch',
              }}
            >
              « {lectureBody} »
            </blockquote>
            {lectureRef ? (
              <div style={{ fontSize: 12.5, color: 'var(--c-text-muted)' }}>{lectureRef}</div>
            ) : null}
          </div>
        </Link>
      ) : null}
    </section>
  )
}
