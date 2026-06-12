import type { Metadata } from 'next'
import { buildCanonical } from './build-canonical'

// NB : uniquement des types OpenGraph supportés par Next Metadata.
// 'event' n'en fait PAS partie (throw "Invalid OpenGraph type" au runtime) —
// les événements passent par type 'article' + JSON-LD schema.org/Event.
type PageMetadataType = 'website' | 'article' | 'profile'

interface BuildPageMetadataOptions {
  title: string
  description?: string | null
  canonical: string
  image?: string | null
  imageAlt?: string
  type?: PageMetadataType
  publishedAt?: string | null
  modifiedAt?: string | null
  author?: string | null
  section?: string | null
  siteName?: string
  locale?: string
  twitterSite?: string | null
}

const OG_IMAGE_WIDTH = 1200
const OG_IMAGE_HEIGHT = 630

function truncate(str: string, max: number): string {
  if (str.length <= max) return str
  return str.slice(0, max - 1) + '…'
}

function ensureHttpsImage(url: string | null | undefined): string | null {
  if (!url) return null
  if (/^https:\/\//i.test(url)) return url
  return null
}

export function buildPageMetadata(opts: BuildPageMetadataOptions): Metadata {
  const {
    title,
    description,
    canonical,
    image,
    imageAlt,
    type = 'website',
    publishedAt,
    modifiedAt,
    author,
    section,
    siteName = 'Paroisse Nîmes Sud-Ouest',
    locale = 'fr_FR',
    twitterSite,
  } = opts

  const ogTitle = truncate(title, 95)
  const ogDescription = description ? truncate(description, 200) : undefined

  const safeImage = ensureHttpsImage(image)
  const ogImage = safeImage
    ? {
        url: safeImage,
        width: OG_IMAGE_WIDTH,
        height: OG_IMAGE_HEIGHT,
        alt: imageAlt ?? ogTitle,
      }
    : undefined

  const metadata: Metadata = {
    title: ogTitle,
    description: ogDescription,
    alternates: { canonical: buildCanonical(canonical) },
    openGraph: {
      title: ogTitle,
      description: ogDescription,
      url: buildCanonical(canonical),
      siteName,
      locale,
      // Next.js Metadata type l'union OG de façon discriminée ; 'profile' est
      // supporté au runtime mais le cast simplifie le typage.
      type: type as 'website' | 'article',
      images: ogImage ? [ogImage] : undefined,
      ...(type === 'article' && publishedAt
        ? {
            article: {
              publishedTime: publishedAt,
              modifiedTime: modifiedAt ?? undefined,
              authors: author ? [author] : undefined,
              section: section ?? undefined,
            },
          }
        : {}),
    },
    twitter: {
      card: 'summary_large_image',
      title: ogTitle,
      description: ogDescription,
      images: ogImage ? [ogImage] : undefined,
      site: twitterSite ?? undefined,
    },
  }

  return metadata
}
