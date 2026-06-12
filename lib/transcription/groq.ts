/**
 * Client minimal de transcription audio via l'API Groq (Whisper).
 *
 * Pas de SDK — fetch natif vers l'endpoint OpenAI-compatible de Groq.
 * Modèle : whisper-large-v3-turbo (rapide, français correct, free tier).
 *
 * Limites free tier Groq : fichier ≤ ~25 Mo. Au-delà : skip avec warning,
 * la transcription reste manuelle.
 */

import { getEnv } from '@/lib/env'
import { logger } from '@/lib/logger'

export const GROQ_TRANSCRIPTION_URL = 'https://api.groq.com/openai/v1/audio/transcriptions'
export const GROQ_WHISPER_MODEL = 'whisper-large-v3-turbo'

/** Limite de taille fichier du free tier Groq (~25 Mo). */
export const GROQ_MAX_FILE_BYTES = 25 * 1024 * 1024

/** Timeout par tentative — un audio de 20 min se transcrit en < 1 min sur Groq. */
const REQUEST_TIMEOUT_MS = 120_000

/** Timeout du fetch de l'audio depuis le storage. */
const AUDIO_FETCH_TIMEOUT_MS = 60_000

export type TranscriptionResult =
  | { ok: true; text: string }
  | {
      ok: false
      reason: 'disabled' | 'too-large' | 'audio-fetch' | 'api-error' | 'empty'
      detail?: string
    }

/** La feature est-elle activée ? (clé présente dans l'env) */
export function isGroqConfigured(): boolean {
  return Boolean(getEnv().GROQ_API_KEY)
}

interface TranscribeInput {
  /** URL absolue du fichier audio (storage Supabase ou route Payload). */
  audioUrl: string
  filename: string
  mimeType: string
  /** Taille connue (octets) — évite un fetch inutile si trop gros. */
  filesize?: number | null
}

/**
 * Récupère l'audio depuis le storage puis le transcrit via Groq.
 * Ne throw jamais — retourne toujours un TranscriptionResult.
 */
export async function transcribeAudio(input: TranscribeInput): Promise<TranscriptionResult> {
  const apiKey = getEnv().GROQ_API_KEY
  if (!apiKey) return { ok: false, reason: 'disabled' }

  if (typeof input.filesize === 'number' && input.filesize > GROQ_MAX_FILE_BYTES) {
    return {
      ok: false,
      reason: 'too-large',
      detail: `${(input.filesize / 1024 / 1024).toFixed(1)} Mo > ${String(GROQ_MAX_FILE_BYTES / 1024 / 1024)} Mo`,
    }
  }

  // ── 1. Fetch de l'audio depuis le storage ──────────────────
  let audioBuffer: ArrayBuffer
  try {
    const res = await fetch(input.audioUrl, {
      signal: AbortSignal.timeout(AUDIO_FETCH_TIMEOUT_MS),
    })
    if (!res.ok) {
      return { ok: false, reason: 'audio-fetch', detail: `HTTP ${String(res.status)}` }
    }
    audioBuffer = await res.arrayBuffer()
  } catch (err) {
    return {
      ok: false,
      reason: 'audio-fetch',
      detail: err instanceof Error ? err.message : String(err),
    }
  }

  // Re-check taille réelle (filesize peut être absent du doc media)
  if (audioBuffer.byteLength > GROQ_MAX_FILE_BYTES) {
    return {
      ok: false,
      reason: 'too-large',
      detail: `${(audioBuffer.byteLength / 1024 / 1024).toFixed(1)} Mo > ${String(GROQ_MAX_FILE_BYTES / 1024 / 1024)} Mo`,
    }
  }

  // ── 2. Appel Groq (multipart) — 1 retry sur échec transitoire ──
  let lastDetail = ''
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const form = new FormData()
      form.append('file', new Blob([audioBuffer], { type: input.mimeType }), input.filename)
      form.append('model', GROQ_WHISPER_MODEL)
      form.append('language', 'fr')
      form.append('response_format', 'text')
      form.append('temperature', '0')

      const res = await fetch(GROQ_TRANSCRIPTION_URL, {
        method: 'POST',
        headers: { Authorization: `Bearer ${apiKey}` },
        body: form,
        signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
      })

      if (!res.ok) {
        const body = await res.text().catch(() => '')
        lastDetail = `HTTP ${String(res.status)}: ${body.slice(0, 300)}`
        // 4xx (sauf 429) : inutile de retenter — clé invalide, format refusé…
        if (res.status >= 400 && res.status < 500 && res.status !== 429) {
          return { ok: false, reason: 'api-error', detail: lastDetail }
        }
        logger.warn(
          { attempt, status: res.status, filename: input.filename },
          'groq.transcription.retryable-error',
        )
        continue
      }

      const text = (await res.text()).trim()
      if (!text) return { ok: false, reason: 'empty' }
      return { ok: true, text }
    } catch (err) {
      lastDetail = err instanceof Error ? err.message : String(err)
      logger.warn(
        { attempt, err: lastDetail, filename: input.filename },
        'groq.transcription.attempt-failed',
      )
    }
  }

  return { ok: false, reason: 'api-error', detail: lastDetail }
}
