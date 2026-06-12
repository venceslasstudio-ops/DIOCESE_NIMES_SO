import { describe, it, expect, vi, beforeEach } from 'vitest'
import type { Payload } from 'payload'

import type { Homelie } from '@/payload-types'

// Mock du client Groq — pas d'appel réseau dans les tests unitaires.
vi.mock('@/lib/transcription/groq', () => ({
  isGroqConfigured: vi.fn(() => true),
  transcribeAudio: vi.fn(),
}))

import {
  isLexicalEmpty,
  resolveAudioUrl,
  maybeTranscribeHomelie,
  SKIP_TRANSCRIPTION_CONTEXT_KEY,
} from '@/lib/transcription/transcribe-homelie'
import { isGroqConfigured, transcribeAudio } from '@/lib/transcription/groq'

const mockedIsConfigured = vi.mocked(isGroqConfigured)
const mockedTranscribe = vi.mocked(transcribeAudio)

function lexicalWithText(text: string): unknown {
  return {
    root: {
      type: 'root',
      children: [{ type: 'paragraph', children: [{ type: 'text', text }] }],
    },
  }
}

function makePayload(overrides?: { media?: Record<string, unknown> | null }) {
  const findByID = vi.fn().mockResolvedValue(
    overrides?.media !== undefined
      ? overrides.media
      : {
          id: 42,
          url: '/api/medias/file/homelie.mp3',
          filename: 'homelie.mp3',
          mimeType: 'audio/mpeg',
          filesize: 5 * 1024 * 1024,
        },
  )
  const update = vi.fn().mockResolvedValue({})
  return { payload: { findByID, update } as unknown as Payload, findByID, update }
}

const baseDoc = {
  id: 7,
  titre: 'Homélie test',
  audio: 42,
  transcript: null,
} as unknown as Homelie

describe('isLexicalEmpty', () => {
  it('null / undefined → vide', () => {
    expect(isLexicalEmpty(null)).toBe(true)
    expect(isLexicalEmpty(undefined)).toBe(true)
  })

  it('root sans children ou paragraphe sans texte → vide', () => {
    expect(isLexicalEmpty({ root: { type: 'root', children: [] } })).toBe(true)
    expect(
      isLexicalEmpty({ root: { type: 'root', children: [{ type: 'paragraph', children: [] }] } }),
    ).toBe(true)
    expect(isLexicalEmpty(lexicalWithText('   '))).toBe(true)
  })

  it('texte présent (même imbriqué) → non vide', () => {
    expect(isLexicalEmpty(lexicalWithText('Bonjour'))).toBe(false)
  })
})

describe('resolveAudioUrl', () => {
  it('URL absolue → inchangée', () => {
    expect(resolveAudioUrl('https://cdn.example.com/a.mp3')).toBe('https://cdn.example.com/a.mp3')
  })

  it('URL relative → préfixée par le site (tests/setup.ts → localhost:3000)', () => {
    expect(resolveAudioUrl('/api/medias/file/a.mp3')).toBe(
      'http://localhost:3000/api/medias/file/a.mp3',
    )
  })
})

describe('maybeTranscribeHomelie', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mockedIsConfigured.mockReturnValue(true)
  })

  it('skip propre quand GROQ_API_KEY est absente — ne throw pas', async () => {
    mockedIsConfigured.mockReturnValue(false)
    const { payload, update } = makePayload()

    await expect(maybeTranscribeHomelie(payload, baseDoc)).resolves.toBeUndefined()
    expect(mockedTranscribe).not.toHaveBeenCalled()
    expect(update).not.toHaveBeenCalled()
  })

  it('skip quand le transcript est déjà rempli (idempotence)', async () => {
    const { payload, update } = makePayload()
    const doc = { ...baseDoc, transcript: lexicalWithText('Déjà transcrit') } as Homelie

    await maybeTranscribeHomelie(payload, doc)
    expect(mockedTranscribe).not.toHaveBeenCalled()
    expect(update).not.toHaveBeenCalled()
  })

  it('skip quand aucun audio', async () => {
    const { payload, update } = makePayload()
    const doc = { ...baseDoc, audio: null } as unknown as Homelie

    await maybeTranscribeHomelie(payload, doc)
    expect(mockedTranscribe).not.toHaveBeenCalled()
    expect(update).not.toHaveBeenCalled()
  })

  it('succès : écrit le Lexical dans transcript avec le context anti-boucle', async () => {
    mockedTranscribe.mockResolvedValue({ ok: true, text: 'Frères et sœurs.\n\nAmen.' })
    const { payload, update } = makePayload()

    await maybeTranscribeHomelie(payload, baseDoc)

    expect(mockedTranscribe).toHaveBeenCalledWith({
      audioUrl: 'http://localhost:3000/api/medias/file/homelie.mp3',
      filename: 'homelie.mp3',
      mimeType: 'audio/mpeg',
      filesize: 5 * 1024 * 1024,
    })
    expect(update).toHaveBeenCalledTimes(1)
    const args = update.mock.calls[0]?.[0] as
      | {
          collection: string
          id: number
          data: { transcript: { root: { children: unknown[] } } }
          context: Record<string, unknown>
        }
      | undefined
    expect(args?.collection).toBe('homelies')
    expect(args?.id).toBe(7)
    expect(args?.context[SKIP_TRANSCRIPTION_CONTEXT_KEY]).toBe(true)
    expect(args?.data.transcript.root.children).toHaveLength(2)
  })

  it("échec API : log et n'écrit rien, sans throw", async () => {
    mockedTranscribe.mockResolvedValue({ ok: false, reason: 'api-error', detail: 'HTTP 500' })
    const { payload, update } = makePayload()

    await expect(maybeTranscribeHomelie(payload, baseDoc)).resolves.toBeUndefined()
    expect(update).not.toHaveBeenCalled()
  })

  it('media introuvable : skip sans throw', async () => {
    const { payload, update } = makePayload({ media: null })

    await expect(maybeTranscribeHomelie(payload, baseDoc)).resolves.toBeUndefined()
    expect(mockedTranscribe).not.toHaveBeenCalled()
    expect(update).not.toHaveBeenCalled()
  })
})
