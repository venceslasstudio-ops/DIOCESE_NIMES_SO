import type { CollectionBeforeChangeHook } from 'payload'

import { extractPlainText, type LexicalRoot } from '../lib/payload/lexical'

const MIN_TEXT_CHARS = 100

const relationId = (v: unknown): number | string | null => {
  if (v === null || v === undefined) return null
  if (typeof v === 'number' || typeof v === 'string') return v
  if (typeof v === 'object' && 'id' in v) return (v as { id: number | string }).id
  return null
}

/**
 * beforeChange Homelies — met en file la synthèse vocale (flux texte→TTS).
 *
 * - Texte présent (≥ 100 caractères) et pas d'audio → `audioStatus: 'pending'` ;
 *   le cron /api/cron/generate-homelie-audio fera la génération (jamais inline).
 * - Texte modifié alors que l'audio existant était GÉNÉRÉ → re-génération.
 * - Audio déposé manuellement → la génération s'efface (statut remis à null),
 *   le fichier de l'utilisateur fait foi.
 * - Les écritures du cron passent `context.ttsGeneration` et ne re-queuent rien.
 */
export const queueHomelieAudio: CollectionBeforeChangeHook = ({ data, originalDoc, context }) => {
  // eslint-disable-next-line @typescript-eslint/no-unnecessary-condition
  if (context?.ttsGeneration) return data

  const orig = (originalDoc ?? {}) as Record<string, unknown>

  const newAudioId = data.audio !== undefined ? relationId(data.audio) : undefined
  const origAudioId = relationId(orig.audio)

  // Dépôt manuel d'un fichier : on sort du circuit TTS.
  if (newAudioId !== undefined && newAudioId !== null && newAudioId !== origAudioId) {
    return { ...data, audioGenere: false, audioStatus: null, ttsError: null }
  }

  const transcript = (data.transcript !== undefined ? data.transcript : orig.transcript) as
    | LexicalRoot
    | undefined
  const texte = extractPlainText(transcript ?? null)
  if (texte.length < MIN_TEXT_CHARS) return data

  const hasAudio = (newAudioId !== undefined ? newAudioId : origAudioId) !== null
  const transcriptChanged =
    data.transcript !== undefined &&
    JSON.stringify(data.transcript) !== JSON.stringify(orig.transcript ?? null)
  const audioEstGenere = Boolean(orig.audioGenere)

  if (!hasAudio || (audioEstGenere && transcriptChanged)) {
    return { ...data, audioStatus: 'pending', ttsError: null }
  }
  return data
}
