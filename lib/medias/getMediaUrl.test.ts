import { describe, it, expect } from 'vitest'
import { getMediaUrl, classifyMedia } from './getMediaUrl'
import type { Media } from '@/payload-types'

const makeMedia = (overrides: Partial<Media> = {}): Media =>
  ({
    id: 1,
    url: 'https://cdn.example.com/image.jpg',
    mimeType: 'image/jpeg',
    filename: 'image.jpg',
    updatedAt: '2024-01-01T00:00:00.000Z',
    createdAt: '2024-01-01T00:00:00.000Z',
    ...overrides,
  }) as Media

describe('getMediaUrl', () => {
  it('retourne null si media est null', () => {
    expect(getMediaUrl(null)).toBeNull()
  })

  it('retourne null si media est undefined', () => {
    expect(getMediaUrl(undefined)).toBeNull()
  })

  it("retourne l'url principale sans size", () => {
    const media = makeMedia({ url: 'https://cdn.example.com/img.jpg' })
    expect(getMediaUrl(media)).toBe('https://cdn.example.com/img.jpg')
  })

  it('retourne la variante size si disponible', () => {
    const media = makeMedia({
      mimeType: 'image/jpeg',
      sizes: {
        thumbnail: {
          url: 'https://cdn.example.com/img-thumb.jpg',
          width: 300,
          height: 200,
          mimeType: 'image/jpeg',
          filesize: 1000,
          filename: 'thumb.jpg',
        },
      },
    })
    expect(getMediaUrl(media, 'thumbnail')).toBe('https://cdn.example.com/img-thumb.jpg')
  })

  it("fallback sur url principale si la variante n'existe pas", () => {
    const media = makeMedia({ url: 'https://cdn.example.com/img.jpg', sizes: {} })
    expect(getMediaUrl(media, 'card')).toBe('https://cdn.example.com/img.jpg')
  })

  it('retourne url directe pour audio (pas de variante)', () => {
    const media = makeMedia({ mimeType: 'audio/mpeg', url: 'https://cdn.example.com/audio.mp3' })
    expect(getMediaUrl(media, 'thumbnail')).toBe('https://cdn.example.com/audio.mp3')
  })

  it('retourne url directe pour SVG (pas de variante raster)', () => {
    const media = makeMedia({ mimeType: 'image/svg+xml', url: 'https://cdn.example.com/icon.svg' })
    expect(getMediaUrl(media, 'card')).toBe('https://cdn.example.com/icon.svg')
  })

  it('retourne null si url est absent', () => {
    const media = makeMedia({ url: undefined })
    expect(getMediaUrl(media)).toBeNull()
  })
})

describe('classifyMedia', () => {
  it('classifie une image JPEG', () => {
    expect(classifyMedia(makeMedia({ mimeType: 'image/jpeg' }))).toBe('image')
  })

  it('classifie un audio', () => {
    expect(classifyMedia(makeMedia({ mimeType: 'audio/mpeg' }))).toBe('audio')
  })

  it('classifie un PDF', () => {
    expect(classifyMedia(makeMedia({ mimeType: 'application/pdf' }))).toBe('pdf')
  })

  it('retourne unknown pour type inconnu', () => {
    expect(classifyMedia(makeMedia({ mimeType: 'video/mp4' }))).toBe('unknown')
  })

  it('retourne unknown pour media null', () => {
    expect(classifyMedia(null)).toBe('unknown')
  })

  it('retourne unknown si mimeType absent', () => {
    expect(classifyMedia(makeMedia({ mimeType: undefined }))).toBe('unknown')
  })
})
