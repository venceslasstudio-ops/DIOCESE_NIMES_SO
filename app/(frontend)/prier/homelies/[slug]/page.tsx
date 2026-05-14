import { notFound } from 'next/navigation'
import Link from 'next/link'
import { ChevronRight } from 'lucide-react'
import type { Metadata } from 'next'
import { format } from 'date-fns'
import { fr } from 'date-fns/locale/fr'
import dynamic from 'next/dynamic'
import { getHomelieBySlug } from '../../../../../lib/feed/homelies'
import { LexicalContent } from '../../../../../components/annonces/lexical-content'
import { buildPageMetadata } from '../../../../../lib/seo/build-page-metadata'
import { buildBlogPosting } from '../../../../../lib/seo/schema/build-blog-posting'
import { buildBreadcrumb } from '../../../../../lib/seo/schema/build-breadcrumb'
import { JsonLd } from '../../../../../components/seo/json-ld'

const CustomAudioPlayer = dynamic(
  () =>
    import('../../../../../components/prier/homelies/custom-audio-player').then(
      (m) => m.CustomAudioPlayer,
    ),
  {
    loading: () => <div className="bg-muted mb-10 h-24 w-full animate-pulse rounded-xl" />,
  },
)

interface Props {
  params: Promise<{ slug: string }>
}

import { getEnv } from '../../../../../lib/env'
const APP_URL = getEnv().NEXT_PUBLIC_SITE_URL

function formatDuration(seconds?: number | null): string | undefined {
  if (!seconds || seconds <= 0) return undefined
  const m = Math.floor(seconds / 60)
  const s = Math.round(seconds % 60)
  if (m === 0) return `PT${String(s)}S`
  if (s === 0) return `PT${String(m)}M`
  return `PT${String(m)}M${String(s)}S`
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

  // Safe cast for relation to ensure we have URL
  const audioMedia = homelie.audio as { url?: string; alt?: string; duration?: number } | undefined
  const audioUrl = audioMedia?.url ?? ''
  const canonicalUrl = `${APP_URL}/prier/homelies/${slug}`

  const durationIso = formatDuration(audioMedia?.duration)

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

  return (
    <>
      <JsonLd data={blogLd} />
      <JsonLd data={breadcrumbLd} />
      <div className="mx-auto max-w-3xl px-4 py-6 md:py-10">
        <nav
          className="text-muted-foreground mb-6 flex flex-wrap items-center gap-y-2 text-sm"
          aria-label="Fil d'ariane"
        >
          <Link href="/prier" className="hover:text-foreground transition-colors">
            Prier
          </Link>
          <ChevronRight className="mx-2 h-4 w-4 flex-shrink-0" />
          <Link href="/prier/homelies" className="hover:text-foreground transition-colors">
            Homélies
          </Link>
          <ChevronRight className="mx-2 h-4 w-4 flex-shrink-0" />
          <span
            className="text-foreground max-w-[200px] truncate font-medium sm:max-w-xs"
            aria-current="page"
          >
            {homelie.titre}
          </span>
        </nav>

        <article>
          <header className="mb-8">
            <h1 className="font-display mb-4 text-3xl font-bold tracking-tight sm:text-4xl md:text-5xl">
              {homelie.titre}
            </h1>
            <p className="text-muted-foreground text-lg">
              Par <span className="text-foreground font-medium">{homelie.pretre}</span> •{' '}
              <time dateTime={homelie.date} className="capitalize">
                {dateFormatee}
              </time>
            </p>
          </header>

          {audioUrl ? (
            <div className="mb-10">
              <CustomAudioPlayer src={audioUrl} homelieSlug={homelie.slug ?? undefined} />
            </div>
          ) : null}

          {homelie.transcript && homelie.transcript.root.children.length > 0 ? (
            <div className="prose prose-lg dark:prose-invert max-w-none">
              {/* We cast transcript to any because LexicalContent uses Annonce['contenu'] which is structurally identical */}
              <LexicalContent data={homelie.transcript} />
            </div>
          ) : (
            <p className="text-muted-foreground bg-surface/30 border-border/50 rounded-lg border p-6 text-center italic">
              Aucune transcription disponible pour cette homélie.
            </p>
          )}
        </article>
      </div>
    </>
  )
}
