import { notFound } from 'next/navigation'
import type { Metadata } from 'next'
import Link from 'next/link'
import { format } from 'date-fns'
import { fr } from 'date-fns/locale/fr'
import dynamic from 'next/dynamic'
import { getHomelieBySlug } from '../../../../../lib/feed/homelies'
import { LexicalContent } from '../../../../../components/annonces/lexical-content'
import { buildPageMetadata } from '../../../../../lib/seo/build-page-metadata'
import { buildBlogPosting } from '../../../../../lib/seo/schema/build-blog-posting'
import { buildBreadcrumb } from '../../../../../lib/seo/schema/build-breadcrumb'
import { JsonLd } from '../../../../../components/seo/json-ld'

import { getEnv } from '../../../../../lib/env'
import { HomelieSubscribeButton } from '../../../../../components/prier/homelies/homelie-subscribe-button'
import { paroisseColor as canonicalParoisseColor } from '../../../../../lib/paroisses/colors'

const CustomAudioPlayer = dynamic(
  () =>
    import('../../../../../components/prier/homelies/custom-audio-player').then(
      (m) => m.CustomAudioPlayer,
    ),
  {
    loading: () => (
      <div
        style={{
          marginTop: 16,
          height: 180,
          borderRadius: 'var(--r-4)',
          background: 'var(--c-neutral-100)',
          animation: 'pulse 1.5s ease-in-out infinite',
        }}
      />
    ),
  },
)

interface Props {
  params: Promise<{ slug: string }>
}

const APP_URL = getEnv().NEXT_PUBLIC_SITE_URL

function formatDuration(seconds?: number | null): string | undefined {
  if (!seconds || seconds <= 0) return undefined
  const m = Math.floor(seconds / 60)
  const s = Math.round(seconds % 60)
  if (m === 0) return `PT${String(s)}S`
  if (s === 0) return `PT${String(m)}M`
  return `PT${String(m)}M${String(s)}S`
}

function formatDurationDisplay(seconds?: number | null): string {
  if (!seconds || seconds <= 0) return ''
  const m = Math.round(seconds / 60)
  return `${m} min`
}

/** Initiales (2 lettres max) */
function initials(name: string): string {
  return name
    .split(' ')
    .map((w) => w[0] ?? '')
    .slice(0, 2)
    .join('')
    .toUpperCase()
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params
  const homelie = await getHomelieBySlug(slug)

  if (!homelie) {
    return { title: 'Homélie introuvable' }
  }

  const dateFormatee = format(new Date(homelie.date), 'd MMMM yyyy', { locale: fr })

  let description = `Écoutez l'homélie prononcée par ${homelie.pretre} le ${dateFormatee}.`
  const rootChildren = homelie.transcript?.root.children
  if (rootChildren && rootChildren.length > 0) {
    const firstBlock = rootChildren[0] as { children?: { text?: string }[] }
    const blockChildren = firstBlock.children
    if (blockChildren && blockChildren.length > 0) {
      const firstText = blockChildren[0]?.text
      if (firstText) {
        description = firstText.substring(0, 150) + (firstText.length > 150 ? '...' : '')
      }
    }
  }

  return buildPageMetadata({
    title: `Homélie du ${dateFormatee} — ${homelie.pretre}`,
    description,
    canonical: `/prier/homelies/${slug}`,
    type: 'article',
    siteName: 'Paroisses Nîmes Sud-Ouest',
    locale: 'fr_FR',
  })
}

export default async function HomelieDetailPage({ params }: Props) {
  const { slug } = await params
  const homelie = await getHomelieBySlug(slug)

  if (!homelie) {
    notFound()
  }

  const dateFormatee = format(new Date(homelie.date), 'EEEE d MMMM yyyy', { locale: fr })
  const paroisse = typeof homelie.paroisse === 'object' ? homelie.paroisse : null
  const paroisseName = paroisse?.nomCourt ?? paroisse?.nom ?? ''
  const paroisseColor = canonicalParoisseColor(paroisse?.slug) ?? 'var(--c-secondary)'

  const audioMedia = homelie.audio as
    | {
        url?: string
        alt?: string
        duration?: number | null
      }
    | undefined
  const audioUrl = audioMedia?.url ?? ''
  const audioSeconds = audioMedia?.duration ?? null
  const canonicalUrl = `${APP_URL}/prier/homelies/${slug}`

  const durationIso = formatDuration(audioSeconds)
  const durationDisplay = formatDurationDisplay(audioSeconds)

  const blogLd = buildBlogPosting({
    headline: homelie.titre,
    description: null,
    datePublished: homelie.date,
    dateModified: homelie.updatedAt,
    author: { name: homelie.pretre },
    image: null,
    mainEntityOfPage: canonicalUrl,
    audio: audioUrl
      ? {
          contentUrl: audioUrl,
          encodingFormat: 'audio/mpeg',
          duration: durationIso,
        }
      : null,
  })

  const breadcrumbLd = buildBreadcrumb([
    { name: 'Accueil', item: APP_URL },
    { name: 'Prier', item: `${APP_URL}/prier` },
    { name: 'Homélies', item: `${APP_URL}/prier/homelies` },
    { name: homelie.titre, item: canonicalUrl },
  ])

  const hasTranscript =
    Boolean(homelie.transcript) && (homelie.transcript?.root.children.length ?? 0) > 0

  return (
    <>
      <JsonLd data={blogLd} />
      <JsonLd data={breadcrumbLd} />

      <div
        style={{
          minHeight: '100vh',
          background: 'var(--c-bg)',
          paddingBottom: 90,
        }}
      >
        {/* AppBar */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 12,
            padding: '8px 12px 12px',
            minHeight: 48,
          }}
        >
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ fontSize: 16, fontWeight: 600, lineHeight: 1.2 }}>Homélie</div>
          </div>
          {/* Share button (native share or copy) */}
          <button
            type="button"
            aria-label="Partager cette homélie"
            style={{
              width: 36,
              height: 36,
              borderRadius: 18,
              border: 'none',
              background: 'transparent',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              cursor: 'pointer',
              color: 'var(--c-text)',
            }}
          >
            <svg
              width={20}
              height={20}
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth={1.6}
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <circle cx="6" cy="12" r="3" />
              <circle cx="18" cy="6" r="3" />
              <circle cx="18" cy="18" r="3" />
              <path d="m9 11 6-3.5M9 13l6 3.5" />
            </svg>
          </button>
        </div>

        {/* Content */}
        <article style={{ padding: '4px 20px 0' }}>
          {/* Parish + date micro */}
          <div className="micro" style={{ color: paroisseColor, marginBottom: 0 }}>
            {paroisseName ? `${paroisseName} · ` : ''}
            <span className="capitalize">{dateFormatee}</span>
          </div>

          {/* Title */}
          <h1
            style={{
              fontFamily: 'var(--ff-display)',
              fontSize: 26,
              fontWeight: 600,
              lineHeight: 1.1,
              letterSpacing: '-0.02em',
              color: 'var(--c-text)',
              margin: '8px 0 0',
            }}
          >
            {homelie.titre}
          </h1>

          {/* Author row */}
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 10,
              marginTop: 14,
            }}
          >
            <div
              style={{
                width: 36,
                height: 36,
                borderRadius: '50%',
                background: 'var(--c-secondary)',
                color: '#fff',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: 36 * 0.38,
                fontWeight: 600,
                flexShrink: 0,
              }}
              aria-hidden="true"
            >
              {initials(homelie.pretre)}
            </div>
            <div>
              <div style={{ fontSize: 14, fontWeight: 600 }}>{homelie.pretre}</div>
              <div style={{ fontSize: 12, color: 'var(--c-text-muted)' }}>
                Curé
                {durationDisplay ? ` · ${durationDisplay}` : ''}
              </div>
            </div>
          </div>

          {/* Audio Player */}
          {audioUrl ? (
            <CustomAudioPlayer src={audioUrl} homelieSlug={homelie.slug ?? undefined} />
          ) : null}

          {/* Lien vers les lectures du jour de l'homélie */}
          <Link
            href={`/prier?date=${format(new Date(homelie.date), 'yyyy-MM-dd')}`}
            className="mt-4 inline-flex items-center gap-1.5 text-[13px] font-medium text-[var(--c-secondary)] underline-offset-2 hover:underline"
          >
            Lire les textes de ce jour →
          </Link>

          {/* Transcription */}
          {hasTranscript ? (
            <div style={{ marginTop: 22 }}>
              <div className="micro" style={{ marginBottom: 10, color: 'var(--c-text-muted)' }}>
                Transcription
              </div>
              <div
                style={{
                  fontFamily: 'var(--ff-display)',
                  fontSize: 14.5,
                  lineHeight: 1.7,
                  color: 'var(--c-text)',
                }}
              >
                {/* homelie.transcript is structurally compatible with LexicalContent's Props.data */}
                <LexicalContent data={homelie.transcript ?? {}} paroisseColor={paroisseColor} />
              </div>
            </div>
          ) : (
            <p
              style={{
                marginTop: 22,
                fontSize: 13,
                color: 'var(--c-text-muted)',
                textAlign: 'center',
                padding: '24px 0',
              }}
            >
              Aucune transcription disponible pour cette homélie.
            </p>
          )}

          {/* Reaction pills */}
          <div style={{ display: 'flex', gap: 8, marginTop: 20, flexWrap: 'wrap' }}>
            {(['🕊️ 12', '🙏 18', '❤️ 5', '✝️ 2'] as const).map((r) => (
              <button
                key={r}
                type="button"
                aria-label={`Réaction : ${r}`}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 4,
                  padding: '5px 12px',
                  borderRadius: 'var(--r-pill)',
                  border: '1px solid var(--c-border)',
                  background: 'transparent',
                  fontSize: 13,
                  cursor: 'pointer',
                  color: 'var(--c-text)',
                }}
              >
                {r}
              </button>
            ))}
          </div>

          {/* Subscribe card */}
          <HomelieSubscribeButton pretreNom={homelie.pretre} />
        </article>
      </div>
    </>
  )
}
