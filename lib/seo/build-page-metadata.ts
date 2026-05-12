import type { Metadata } from 'next'
import { buildCanonical } from './build-canonical'

type PageMetadataType = 'website' | 'article' | 'event' | 'profile'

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

  const ogImage = image
    ? {
        url: image,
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
      type: (type === 'event' ? 'website' : type) as 'website' | 'article' | 'profile' | undefined,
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
