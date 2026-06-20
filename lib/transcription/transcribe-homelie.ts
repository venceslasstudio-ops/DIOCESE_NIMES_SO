/**
 * Orchestration de la transcription automatique d'une homélie.
 *
 * Appelé en fire-and-forget par hooks/transcribeHomelie.ts :
 * audio présent + transcript vide + GROQ_API_KEY configurée
 * → Whisper (Groq) → Lexical → payload.update (anti-boucle via context).
 *
 * Idempotence : « transcript vide » fait office de flag — pas de champ DB
 * supplémentaire, pas de migration. Un échec log et s'arrête, sans jamais
 * impacter la sauvegarde de l'homélie.
 */

import type { Payload } from 'payload'

import { getEnv } from '@/lib/env'
import { logger } from '@/lib/logger'
import { textToLexical } from '@/lib/lexical/text-to-lexical'
import { isGroqConfigured, transcribeAudio } from '@/lib/transcription/groq'
import type { Homelie, Media } from '@/payload-types'

/** Context key partagé hook ↔ update pour casser la boucle afterChange. */
export const SKIP_TRANSCRIPTION_CONTEXT_KEY = 'skipTranscriptionHook'

/** Un richText Lexical est « vide » si null/absent ou sans aucun texte. */
export function isLexicalEmpty(value: unknown): boolean {
  if (value === null || value === undefined) return true
  if (typeof value !== 'object') return true
  const root = (value as { root?: { children?: unknown[] } }).root
  if (!root || !Array.isArray(root.children)) return true
  return !hasText(root.children)
}

function hasText(nodes: unknown[]): boolean {
  for (const node of nodes) {
    if (typeof node !== 'object' || node === null) continue
    const n = node as { type?: string; text?: string; children?: unknown[] }
    if (n.type === 'text' && typeof n.text === 'string' && n.text.trim().length > 0) return true
    if (Array.isArray(n.children) && hasText(n.children)) return true
  }
  return false
}

/** Résout une URL absolue vers le fichier audio (storage ou route Payload). */
export function resolveAudioUrl(mediaUrl: string): string | null {
  if (/^https?:\/\//.test(mediaUrl)) return mediaUrl
  const env = getEnv()
  const base = env.SITE_URL ?? env.NEXT_PUBLIC_SITE_URL
  if (!base) return null
  return `${base.replace(/\/$/, '')}${mediaUrl.startsWith('/') ? '' : '/'}${mediaUrl}`
}

const getRelId = (val: unknown): string | number | null => {
  if (typeof val === 'string' || typeof val === 'number') return val
  if (val && typeof val === 'object' && 'id' in val) {
    const id = val.id
    if (typeof id === 'string' || typeof id === 'number') return id
  }
  return null
}

/**
 * Transcrit l'audio d'une homélie si nécessaire, puis écrit le résultat
 * dans le champ `transcript`. Ne throw jamais.
 */
export async function maybeTranscribeHomelie(payload: Payload, doc: Homelie): Promise<void> {
  const docId = doc.id

  if (!isGroqConfigured()) {
    logger.info({ homelie: docId }, 'transcription.skip.groq-non-configure')
    return
  }

  if (!isLexicalEmpty(doc.transcript)) {
    logger.info({ homelie: docId }, 'transcription.skip.transcript-deja-rempli')
    return
  }

  const audioId = getRelId(doc.audio)
  if (audioId === null) {
    logger.info({ homelie: docId }, 'transcription.skip.audio-absent')
    return
  }

  try {
    // Recharger le media : en afterChange, doc.audio peut être un simple ID.
    const media = (await payload.findByID({
      collection: 'medias',
      id: audioId,
      depth: 0,
      overrideAccess: true,
    })) as Media | null

    if (!media?.url || !media.filename) {
      logger.warn({ homelie: docId, media: audioId }, 'transcription.skip.media-sans-url')
      return
    }

    const audioUrl = resolveAudioUrl(media.url)
    if (!audioUrl) {
      logger.warn({ homelie: docId, media: audioId }, 'transcription.skip.url-irresoluble')
      return
    }

    const result = await transcribeAudio({
      audioUrl,
      filename: media.filename,
      mimeType: media.mimeType ?? 'audio/mpeg',
      filesize: media.filesize,
    })

    if (!result.ok) {
      const ctx = { homelie: docId, media: audioId, reason: result.reason, detail: result.detail }
      if (result.reason === 'too-large' || result.reason === 'api-error') {
        logger.warn(ctx, `transcription.skip.${result.reason}`)
      } else {
        logger.info(ctx, `transcription.skip.${result.reason}`)
      }
      return
    }

    await payload.update({
      collection: 'homelies',
      id: docId,
      data: { transcript: textToLexical(result.text) as Homelie['transcript'] },
      // Anti-boucle : le hook afterChange vérifie ce flag et ne se redéclenche pas.
      context: { [SKIP_TRANSCRIPTION_CONTEXT_KEY]: true },
      overrideAccess: true,
    })

    logger.info(
      { homelie: docId, media: audioId, chars: result.text.length },
      'transcription.success',
    )
  } catch (err) {
    // Fire-and-forget : on log, jamais de throw (la sauvegarde est déjà faite).
    logger.error({ homelie: docId, err }, 'transcription.error')
  }
}
