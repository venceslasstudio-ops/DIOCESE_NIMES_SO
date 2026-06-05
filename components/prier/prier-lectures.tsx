import sanitizeHtml from 'sanitize-html'
import { getLecturesDuJour } from '@/lib/aelf/get-lectures'

const ALLOWED_TAGS = ['b', 'i', 'em', 'strong', 'a', 'p', 'br', 'span', 'div'] as const
const ALLOWED_ATTRS = { a: ['href', 'target', 'rel'] }

function sanitize(html: string): string {
  return sanitizeHtml(html, {
    allowedTags: [...ALLOWED_TAGS],
    allowedAttributes: ALLOWED_ATTRS,
  })
}

// ─── Sub-components (all server) ─────────────────────────────────────────────

function SectionHead({ children, right }: { children: React.ReactNode; right?: React.ReactNode }) {
  return (
    <div
      style={{
        display: 'flex',
        alignItems: 'baseline',
        justifyContent: 'space-between',
        padding: '20px 16px 8px',
      }}
    >
      <p
        style={{
          fontSize: 10.5,
          fontWeight: 600,
          letterSpacing: '0.12em',
          textTransform: 'uppercase',
          color: 'var(--c-text-muted)',
          margin: 0,
        }}
      >
        {children}
      </p>
      {right}
    </div>
  )
}

function SaintCard({ nom, description }: { nom: string; description?: string }) {
  return (
    <div style={{ padding: '0 16px' }}>
      <div
        style={{
          background: 'var(--c-surface)',
          border: '1px solid var(--c-border)',
          borderRadius: 'var(--r-4)',
          padding: 14,
          display: 'flex',
          gap: 12,
          alignItems: 'center',
        }}
      >
        {/* Sage circle with star — l'or est réservé à la couleur liturgique
            "Or" (fêtes). Pour le Saint du jour quotidien, sage = continuité
            spirituelle sans voler la sémantique liturgique (fix I5). */}
        <div
          style={{
            width: 56,
            height: 56,
            borderRadius: '50%',
            background: 'var(--c-sage-soft)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            flexShrink: 0,
            color: 'var(--c-sage)',
          }}
          aria-hidden="true"
        >
          <StarIcon />
        </div>
        {/* Text */}
        <div style={{ flex: 1, minWidth: 0 }}>
          <p
            style={{
              fontFamily: 'var(--ff-display)',
              fontSize: 17,
              fontWeight: 500,
              color: 'var(--c-text)',
              margin: 0,
            }}
          >
            {nom}
          </p>
          {description ? (
            <p
              style={{
                fontSize: 12.5,
                color: 'var(--c-text-muted)',
                marginTop: 2,
                marginBottom: 0,
              }}
            >
              {description}
            </p>
          ) : null}
        </div>
      </div>
    </div>
  )
}

interface LectureCardProps {
  label: string
  titre: string
  reference?: string | null
  contenu: string
  isEvangile?: boolean
  refrainPsalmique?: string | null
}

function LectureCard({
  label,
  titre,
  reference,
  contenu,
  isEvangile,
  refrainPsalmique,
}: LectureCardProps) {
  const isPsalm = label.toLowerCase().includes('psaume')

  return (
    <div
      style={{
        background: isEvangile
          ? 'linear-gradient(180deg, #ECF4E5 0%, var(--c-surface) 100%)'
          : 'var(--c-surface)',
        border: '1px solid var(--c-border)',
        borderRadius: 'var(--r-4)',
        padding: 16,
        marginBottom: 10,
      }}
    >
      {/* Micro label */}
      <p
        style={{
          fontSize: 10.5,
          fontWeight: 600,
          letterSpacing: '0.12em',
          textTransform: 'uppercase',
          color: 'var(--c-secondary)',
          margin: 0,
        }}
      >
        {label}
      </p>

      {/* Title */}
      <p
        style={{
          fontFamily: 'var(--ff-display)',
          fontSize: 15.5,
          fontWeight: 500,
          marginTop: 4,
          marginBottom: 0,
          fontStyle: isPsalm ? 'normal' : 'italic',
          color: 'var(--c-text)',
        }}
      >
        {titre}
      </p>

      {/* Reference */}
      {reference ? (
        <p
          style={{
            fontSize: 11.5,
            color: 'var(--c-text-muted)',
            marginTop: 2,
            marginBottom: 0,
          }}
        >
          {reference}
        </p>
      ) : null}

      {/* Psalm refrain */}
      {isPsalm && refrainPsalmique ? (
        <div
          style={{
            fontSize: 14.5,
            lineHeight: 1.65,
            marginTop: 12,
          }}
        >
          <strong>R/ {refrainPsalmique}</strong>
          <div
            style={{
              fontFamily: 'var(--ff-display)',
              fontStyle: 'italic',
              color: 'var(--c-text-secondary)',
              marginTop: 6,
            }}
            dangerouslySetInnerHTML={{ __html: sanitize(contenu) }}
          />
        </div>
      ) : (
        <div
          style={{
            fontSize: isEvangile ? 15 : 14.5,
            lineHeight: isEvangile ? 1.7 : 1.65,
            marginTop: 12,
            fontFamily: 'var(--ff-display)',
            color: 'var(--c-text)',
          }}
          dangerouslySetInnerHTML={{ __html: sanitize(contenu) }}
        />
      )}
    </div>
  )
}

// ─── Fallback iframe ──────────────────────────────────────────────────────────

function LecturesFallback({ url }: { url: string }) {
  return (
    <div style={{ padding: '0 16px' }}>
      <div
        style={{
          background: 'var(--c-surface)',
          border: '1px solid var(--c-border)',
          borderRadius: 'var(--r-4)',
          overflow: 'hidden',
          aspectRatio: '4/5',
        }}
      >
        <iframe
          src={url}
          style={{ width: '100%', height: '100%', border: 'none' }}
          title="Lectures du jour AELF"
          sandbox="allow-scripts allow-same-origin"
        />
      </div>
    </div>
  )
}

// ─── Main async server component ─────────────────────────────────────────────

interface PrierLecturesProps {
  date: Date
  dateStr: string
}

export async function PrierLectures({ date: _date, dateStr }: PrierLecturesProps) {
  const data = await getLecturesDuJour(dateStr)

  // Fallback iframe if AELF is unreachable
  if ('fallbackIframeUrl' in data) {
    return (
      <>
        {/* Saint section graceful fallback — warmer than a flat "données
            indisponibles". A decorative cross + sentence that owns the gap. */}
        <SectionHead>Aujourd&apos;hui</SectionHead>
        <div style={{ padding: '0 16px' }}>
          <div
            style={{
              background: 'var(--c-primary-soft)',
              border: '1px solid color-mix(in srgb, var(--c-primary) 18%, transparent)',
              borderRadius: 'var(--r-5)',
              padding: '18px 18px 16px',
              display: 'flex',
              alignItems: 'center',
              gap: 14,
              position: 'relative',
              overflow: 'hidden',
            }}
          >
            <div
              style={{
                width: 56,
                height: 56,
                borderRadius: '50%',
                background: 'color-mix(in srgb, var(--c-sage) 22%, transparent)',
                color: 'var(--c-sage)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: 0,
                fontFamily: 'var(--ff-display)',
                fontSize: 30,
                lineHeight: 1,
              }}
              aria-hidden="true"
            >
              ✠
            </div>
            <div style={{ flex: 1, minWidth: 0 }}>
              <p
                style={{
                  fontFamily: 'var(--ff-display)',
                  fontSize: 17,
                  fontWeight: 500,
                  color: 'var(--c-text)',
                  margin: 0,
                  lineHeight: 1.2,
                  letterSpacing: '-0.01em',
                }}
              >
                Saint du jour
              </p>
              <p
                style={{
                  fontSize: 12.5,
                  color: 'var(--c-text-muted)',
                  marginTop: 4,
                  marginBottom: 0,
                  lineHeight: 1.4,
                  fontStyle: 'italic',
                }}
              >
                Les informations liturgiques arrivent depuis aelf.org. Si elles ne s&apos;affichent
                pas,{' '}
                <a
                  href={`https://www.aelf.org/${dateStr}/romain/messe`}
                  target="_blank"
                  rel="noopener noreferrer"
                  style={{
                    color: 'var(--c-primary)',
                    textDecoration: 'underline',
                    textUnderlineOffset: 2,
                  }}
                >
                  voir directement sur AELF
                </a>
                .
              </p>
            </div>
          </div>
        </div>

        <div
          style={{
            padding: '24px 16px 8px',
            display: 'flex',
            alignItems: 'baseline',
            justifyContent: 'space-between',
            gap: 12,
          }}
        >
          <h3
            style={{
              fontFamily: 'var(--ff-display)',
              fontSize: 22,
              fontWeight: 500,
              letterSpacing: '-0.015em',
              color: 'var(--c-text)',
              margin: 0,
            }}
          >
            Lectures du jour
          </h3>
          <a
            href={`https://www.aelf.org/${dateStr}/romain/messe`}
            target="_blank"
            rel="noopener noreferrer"
            style={{
              fontSize: 12,
              fontWeight: 500,
              color: 'var(--c-secondary)',
              display: 'inline-flex',
              alignItems: 'center',
              gap: 4,
              textDecoration: 'none',
              whiteSpace: 'nowrap',
            }}
            aria-label="Écouter les lectures sur AELF"
          >
            <HeadphonesIcon />
            Écouter
          </a>
        </div>
        <LecturesFallback url={data.fallbackIframeUrl} />
      </>
    )
  }

  const { informations, messes } = data

  // ── Saint du jour ──────────────────────────────────────────────────────────
  // AELF provides `jour_liturgique_nom` (e.g. "Saint Isidore") and `fete`
  const saintNom = informations.jour_liturgique_nom ?? informations.fete ?? 'Saint du jour'
  const saintDescription =
    informations.fete && informations.fete !== saintNom ? informations.fete : undefined

  // ── Gather lectures from first messe ──────────────────────────────────────
  const lectures = messes[0]?.lectures ?? []

  // Identify premiere lecture, psaume, evangile by type string
  const identifyType = (type: string): 'premiere' | 'psaume' | 'evangile' | 'autre' => {
    const t = type.toLowerCase()
    if (t.includes('psaume') || t.includes('psalm')) return 'psaume'
    if (t.includes('vangile') || t.includes('gospel')) return 'evangile'
    if (t.includes('lecture') || t.includes('epistre') || t.includes('épître')) return 'premiere'
    return 'autre'
  }

  return (
    <>
      {/* Saint du jour — single eyebrow "Aujourd'hui" governs the whole strip */}
      <SectionHead>Aujourd&apos;hui</SectionHead>
      <SaintCard nom={saintNom} description={saintDescription} />

      {/* Lectures du jour as a display h3 (no second eyebrow) */}
      <div
        style={{
          padding: '24px 16px 8px',
          display: 'flex',
          alignItems: 'baseline',
          justifyContent: 'space-between',
          gap: 12,
        }}
      >
        <h3
          style={{
            fontFamily: 'var(--ff-display)',
            fontSize: 22,
            fontWeight: 500,
            letterSpacing: '-0.015em',
            color: 'var(--c-text)',
            margin: 0,
          }}
        >
          Lectures du jour
        </h3>
        <a
          href={`https://www.aelf.org/${dateStr}/romain/messe`}
          target="_blank"
          rel="noopener noreferrer"
          style={{
            fontSize: 12,
            fontWeight: 500,
            color: 'var(--c-secondary)',
            display: 'inline-flex',
            alignItems: 'center',
            gap: 4,
            textDecoration: 'none',
            whiteSpace: 'nowrap',
          }}
          aria-label="Écouter les lectures sur AELF"
        >
          <HeadphonesIcon />
          Écouter
        </a>
      </div>

      <div style={{ padding: '0 16px' }}>
        {lectures.length === 0 ? (
          <p
            style={{
              fontSize: 14,
              color: 'var(--c-text-muted)',
              textAlign: 'center',
              padding: '24px 0',
            }}
          >
            Lectures indisponibles pour cette date.
          </p>
        ) : (
          lectures.map((lecture, index) => {
            const kind = identifyType(lecture.type)
            const isEvangile = kind === 'evangile'

            // Label : use the lecture type from AELF directly (capitalised)
            const label = lecture.type.charAt(0).toUpperCase() + lecture.type.slice(1)

            return (
              <LectureCard
                key={index}
                label={label}
                titre={lecture.titre}
                reference={lecture.ref}
                contenu={lecture.contenu}
                isEvangile={isEvangile}
                refrainPsalmique={kind === 'psaume' ? lecture.refrain_psalmique : null}
              />
            )
          })
        )}
      </div>
    </>
  )
}

// ─── Icon helpers ─────────────────────────────────────────────────────────────

function StarIcon() {
  return (
    <svg
      width={28}
      height={28}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.6}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M12 3l2.5 6 6.5.5-5 4.5 1.5 6.5L12 17l-5.5 3.5L8 14 3 9.5 9.5 9z" />
    </svg>
  )
}

function HeadphonesIcon() {
  return (
    <svg
      width={13}
      height={13}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.6}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M4 14v3a2 2 0 0 0 2 2h2v-7H6a2 2 0 0 0-2 2zM20 14v3a2 2 0 0 1-2 2h-2v-7h2a2 2 0 0 1 2 2zM4 14a8 8 0 0 1 16 0" />
    </svg>
  )
}
