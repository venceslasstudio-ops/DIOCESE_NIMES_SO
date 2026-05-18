import type { Metadata } from 'next'
import Link from 'next/link'

import { getVeilleObsequesContact } from '../../../lib/veille-obseques/get-contact'
import { buildPageMetadata } from '../../../lib/seo/build-page-metadata'
import { getEnv } from '../../../lib/env'
import { NavbarSuppressor } from './navbar-suppressor'

export const dynamic = 'force-dynamic'

export const metadata: Metadata = {
  ...buildPageMetadata({
    title: 'Veille obsèques — Paroisse Nîmes Sud-Ouest — Numéro 24/7',
    description:
      'Vous avez perdu un proche ? Un prêtre vous répond 24h/24, 7j/7. Accompagnement chrétien sobre, respectueux, sans jugement.',
    canonical: '/veille-obseques',
  }),
  robots: { index: true, follow: true },
}

export const revalidate = 3600

// ── Icons inline (extracted from primitives, no 'use client' import needed) ──

function PhoneIcon({ size = 22 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.6}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      style={{ flexShrink: 0 }}
    >
      <path d="M21 17v3a2 2 0 0 1-2.2 2 19 19 0 0 1-8.3-3 19 19 0 0 1-6-6A19 19 0 0 1 1.5 4.8 2 2 0 0 1 3.5 2.5h3a2 2 0 0 1 2 1.7 13 13 0 0 0 .7 2.8 2 2 0 0 1-.5 2.1L7.4 10.4a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.5c.9.3 1.8.6 2.8.7A2 2 0 0 1 21 17z" />
    </svg>
  )
}

function InfoIcon({ size = 18 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.6}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      style={{ flexShrink: 0 }}
    >
      <circle cx="12" cy="12" r="9" />
      <path d="M12 8v.5M12 11v6" />
    </svg>
  )
}

function BriefcaseIcon({ size = 18 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.6}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      style={{ flexShrink: 0 }}
    >
      <rect x="3" y="7" width="18" height="13" rx="2" />
      <path d="M8 7V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2M3 13h18" />
    </svg>
  )
}

function CandleIcon({ size = 18 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.6}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      style={{ flexShrink: 0 }}
    >
      <path d="M12 2c-.8 1.5-2 2.5-2 4a2 2 0 0 0 4 0c0-1.5-1.2-2.5-2-4z" />
      <rect x="9" y="9" width="6" height="11" rx="1" />
      <path d="M9 14h6" />
    </svg>
  )
}

function BookIcon({ size = 16 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.6}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      style={{ flexShrink: 0 }}
    >
      <path d="M4 4h7a3 3 0 0 1 3 3v14a2 2 0 0 0-2-2H4z" />
      <path d="M20 4h-7a3 3 0 0 0-3 3v14a2 2 0 0 1 2-2h8z" />
    </svg>
  )
}

function ShareIcon({ size = 20 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.6}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      style={{ flexShrink: 0 }}
    >
      <circle cx="6" cy="12" r="3" />
      <circle cx="18" cy="6" r="3" />
      <circle cx="18" cy="18" r="3" />
      <path d="m9 11 6-3.5M9 13l6 3.5" />
    </svg>
  )
}

// ── Démarches data ────────────────────────────────────────────────────────────

const DEMARCHES = [
  {
    titre: 'Déclarer le décès',
    description: 'À la mairie du lieu sous 24 h.',
    Icon: InfoIcon,
  },
  {
    titre: 'Pompes funèbres',
    description: 'Tu choisis librement. Nous accompagnons la cérémonie religieuse.',
    Icon: BriefcaseIcon,
  },
  {
    titre: 'Préparer la célébration',
    description: "Choix des textes, musiques, témoignages. On t'aide.",
    Icon: CandleIcon,
  },
] as const

// ── Page ──────────────────────────────────────────────────────────────────────

export default async function VeilleObsequesPage() {
  const contact = await getVeilleObsequesContact()
  const env = getEnv()
  const siteUrl = env.NEXT_PUBLIC_SITE_URL

  const hrefTel = `tel:${contact.phoneE164}`

  return (
    <>
      {/* Schema.org EmergencyService JSON-LD — SSR */}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify({
            '@context': 'https://schema.org',
            '@type': 'EmergencyService',
            name: 'Veille obsèques — Paroisses Nîmes Sud-Ouest',
            telephone: contact.phoneE164,
            openingHours: 'Mo-Su 00:00-23:59',
            url: `${siteUrl}/veille-obseques`,
            areaServed: 'Nîmes Sud-Ouest',
            description:
              "Ligne d'écoute et d'accompagnement obsèques 24h/24, 7j/7 par les prêtres des paroisses Nîmes Sud-Ouest.",
            availableLanguage: 'French',
          }),
        }}
      />

      {/* Supprime la navbar globale côté client pour cet écran focus */}
      <NavbarSuppressor />

      {/* App bar */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: 12,
          padding: '8px 12px 12px',
          minHeight: 48,
        }}
      >
        <div style={{ flex: 1 }} />
        <button
          type="button"
          aria-label="Partager cette page"
          style={{
            width: 36,
            height: 36,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            background: 'transparent',
            border: 'none',
            cursor: 'pointer',
            color: 'var(--c-text)',
          }}
        >
          <ShareIcon size={20} />
        </button>
      </div>

      {/* Main scroll area */}
      <div style={{ paddingBottom: 90 }}>
        {/* ── Hero card ── */}
        <div
          style={{
            margin: '0 16px',
            padding: '24px 20px',
            borderRadius: 'var(--r-5)',
            background: 'linear-gradient(170deg, var(--c-rouge-soft) 0%, var(--c-surface) 100%)',
            border: '1px solid color-mix(in srgb, var(--c-urgent) 20%, transparent)',
          }}
        >
          <span className="micro" style={{ color: 'var(--c-urgent)' }}>
            En cas de décès
          </span>

          <h1
            style={{
              fontFamily: 'var(--ff-display)',
              fontSize: 26,
              fontWeight: 600,
              lineHeight: 1.1,
              letterSpacing: '-0.02em',
              color: 'var(--c-text)',
              margin: 0,
              marginTop: 6,
            }}
          >
            Veille obsèques
            <br />
            24 h / 24, 7 j / 7
          </h1>

          <p
            style={{
              fontSize: 13.5,
              color: 'var(--c-text-secondary)',
              marginTop: 12,
              marginBottom: 0,
              lineHeight: 1.55,
            }}
          >
            Un prêtre est joignable à tout moment pour t&apos;accompagner. N&apos;hésite pas à
            appeler, même la nuit.
          </p>

          {/* Tel button */}
          <a
            href={hrefTel}
            aria-label={`Appeler la permanence diocésaine au ${contact.phoneDisplay}, disponible vingt-quatre heures sur vingt-quatre`}
            data-plausible-event-name="obseques-tel-click"
            className="btn btn-urgent btn-block"
            style={{
              marginTop: 20,
              padding: '18px 16px',
              fontSize: 18,
              fontFamily: 'var(--ff-mono)',
              fontWeight: 600,
              letterSpacing: 0.3,
              boxShadow: '0 8px 24px rgba(184,59,59,0.3)',
              gap: 6,
              textDecoration: 'none',
            }}
          >
            <PhoneIcon size={22} />
            {contact.phoneDisplay}
          </a>

          <p
            style={{
              marginTop: 10,
              textAlign: 'center',
              fontSize: 11.5,
              color: 'var(--c-text-muted)',
              marginBottom: 0,
            }}
          >
            Tap pour appeler · Permanence diocésaine
          </p>
        </div>

        {/* ── Section : Démarches immédiates ── */}
        <div
          style={{
            display: 'flex',
            alignItems: 'baseline',
            justifyContent: 'space-between',
            padding: '20px 16px 8px',
          }}
        >
          <span className="micro" style={{ color: 'var(--c-text-muted)' }}>
            Démarches immédiates
          </span>
        </div>

        <div style={{ padding: '0 16px', display: 'flex', flexDirection: 'column', gap: 10 }}>
          {DEMARCHES.map(({ titre, description, Icon }) => (
            <div key={titre} className="card" style={{ padding: 14, display: 'flex', gap: 12 }}>
              <div
                style={{
                  width: 36,
                  height: 36,
                  borderRadius: 'var(--r-2)',
                  background: 'var(--c-rouge-soft)',
                  color: 'var(--c-urgent)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexShrink: 0,
                }}
              >
                <Icon size={18} />
              </div>
              <div style={{ flex: 1 }}>
                <div style={{ fontSize: 14, fontWeight: 600 }}>{titre}</div>
                <div
                  style={{
                    fontSize: 12,
                    color: 'var(--c-text-muted)',
                    marginTop: 3,
                    lineHeight: 1.45,
                  }}
                >
                  {description}
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* ── CTA démarche complète ── */}
        <div style={{ padding: '16px 16px 24px' }}>
          <Link
            href="/demarches/obseques"
            className="btn btn-secondary btn-block"
            style={{ textDecoration: 'none', gap: 6 }}
          >
            <BookIcon size={16} />
            Voir la démarche complète
          </Link>
        </div>
      </div>
    </>
  )
}
