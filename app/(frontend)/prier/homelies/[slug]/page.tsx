import { notFound } from 'next/navigation'
import Link from 'next/link'
import { ChevronRight } from 'lucide-react'
import type { Metadata } from 'next'
import { format } from 'date-fns'
import { fr } from 'date-fns/locale/fr'
import { getHomelieBySlug } from '../../../../../lib/feed/homelies'
import { CustomAudioPlayer } from '../../../../../components/prier/homelies/custom-audio-player'
import { LexicalContent } from '../../../../../components/annonces/lexical-content'

interface Props {
  params: Promise<{ slug: string }>
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params
  const homelie = await getHomelieBySlug(slug)

  if (!homelie) {
    return {
      title: 'Homélie introuvable',
    }
  }

  const dateFormatee = format(new Date(homelie.date), 'd MMMM yyyy', { locale: fr })

  // Extract a short description if transcript is available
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

  return {
    title: `Homélie du ${dateFormatee} - ${homelie.pretre}`,
    description,
    openGraph: {
      title: `Homélie du ${dateFormatee} - ${homelie.pretre}`,
      description,
      type: 'article',
    },
  }
}

export default async function HomelieDetailPage({ params }: Props) {
  const { slug } = await params
  const homelie = await getHomelieBySlug(slug)

  if (!homelie) {
    notFound()
  }

  const dateFormatee = format(new Date(homelie.date), 'EEEE d MMMM yyyy', { locale: fr })

  // Safe cast for relation to ensure we have URL
  const audioMedia = homelie.audio as { url?: string; alt?: string } | undefined
  const audioUrl = audioMedia?.url ?? ''

  return (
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
  )
}
