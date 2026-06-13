import 'server-only'

import { getEnv } from '@/lib/env'

/**
 * Client Google Cloud Text-to-Speech (voix Chirp 3 HD fr-FR) pour la
 * génération d'audio d'homélies depuis leur texte (flux texte→TTS).
 *
 * - REST synchrone (`text:synthesize`), MP3 — compatible serverless.
 * - Chirp 3 HD limite chaque requête à ~5 000 octets de texte : on découpe
 *   en chunks ≤ 4 200 octets sur les frontières de phrases, on synthétise
 *   en série, puis on concatène les buffers MP3 (frames même bitrate :
 *   lisible partout).
 * - Pas de SSML sur Chirp 3 HD : la prosodie se pilote par la ponctuation.
 */

const ENDPOINT = 'https://texttospeech.googleapis.com/v1/text:synthesize'
/** Marge sous la limite ~5 000 octets de Chirp 3 HD. */
const MAX_CHUNK_BYTES = 4200

const byteLen = (s: string): number => new TextEncoder().encode(s).length

/**
 * Découpe un texte en chunks ≤ MAX_CHUNK_BYTES, en coupant de préférence
 * aux fins de phrases (. ! ? …) puis aux espaces en dernier recours.
 */
export function chunkText(texte: string, maxBytes = MAX_CHUNK_BYTES): string[] {
  const sentences = texte.match(/[^.!?…]+[.!?…]+["»  ]*|[^.!?…]+$/g) ?? [texte]
  const chunks: string[] = []
  let current = ''

  const pushCurrent = () => {
    const trimmed = current.trim()
    if (trimmed) chunks.push(trimmed)
    current = ''
  }

  for (const sentence of sentences) {
    if (byteLen(current + sentence) <= maxBytes) {
      current += sentence
      continue
    }
    pushCurrent()
    if (byteLen(sentence) <= maxBytes) {
      current = sentence
      continue
    }
    // Phrase isolée trop longue : coupe aux espaces.
    let piece = ''
    for (const word of sentence.split(/\s+/)) {
      if (byteLen(`${piece} ${word}`) > maxBytes) {
        if (piece.trim()) chunks.push(piece.trim())
        piece = word
      } else {
        piece = piece ? `${piece} ${word}` : word
      }
    }
    current = piece
  }
  pushCurrent()
  return chunks
}

export interface SynthesisResult {
  audio: Buffer
  /** Nombre de requêtes API effectuées (suivi du quota gratuit). */
  requests: number
  /** Caractères facturés (quota gratuit Chirp 3 HD : 1 M/mois). */
  characters: number
}

class TtsError extends Error {
  constructor(
    message: string,
    readonly status?: number,
  ) {
    super(message)
    this.name = 'TtsError'
  }
}

async function synthesizeChunk(text: string, apiKey: string, voice: string): Promise<Buffer> {
  const res = await fetch(`${ENDPOINT}?key=${apiKey}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      input: { text },
      voice: { languageCode: 'fr-FR', name: voice },
      audioConfig: { audioEncoding: 'MP3' },
    }),
  })
  if (!res.ok) {
    const body = await res.text().catch(() => '')
    throw new TtsError(`Google TTS ${String(res.status)} : ${body.slice(0, 300)}`, res.status)
  }
  const json: { audioContent?: string } = await res.json()
  if (!json.audioContent) throw new TtsError('Google TTS : réponse sans audioContent')
  return Buffer.from(json.audioContent, 'base64')
}

/** La clé TTS est-elle configurée ? (sinon le cron laisse en pending) */
export function isTtsConfigured(): boolean {
  return Boolean(getEnv().GOOGLE_TTS_API_KEY)
}

/**
 * Synthétise un texte complet d'homélie en un seul buffer MP3.
 * Lance TtsError en cas d'échec d'un chunk (l'appelant pose audioStatus=error).
 */
export async function synthesizeHomelie(texte: string): Promise<SynthesisResult> {
  const env = getEnv()
  const apiKey = env.GOOGLE_TTS_API_KEY
  if (!apiKey) throw new TtsError('GOOGLE_TTS_API_KEY absente')

  const chunks = chunkText(texte)
  const buffers: Buffer[] = []
  for (const chunk of chunks) {
    // En série, volontairement : ~1-3 s par chunk, 2-4 chunks par homélie —
    // largement sous maxDuration=60, et sans rafale sur le quota.
    buffers.push(await synthesizeChunk(chunk, apiKey, env.GOOGLE_TTS_VOICE))
  }
  return {
    audio: Buffer.concat(buffers),
    requests: chunks.length,
    characters: texte.length,
  }
}
