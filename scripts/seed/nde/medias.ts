/**
 * Seed médias NDE — upload via Payload + cache mapping.
 */
import type { BasePayload } from 'payload'
import { uploadMedia } from '../lib/media-uploader'

interface MediaEntry {
  path: string
  alt: string
  caption?: string
  category?: string
}

export async function seedMedias(payload: BasePayload, _force = false) {
  // Les médias sont référencés dans les YAML mais uploadés à la volée
  // lors du seed des collections qui en ont besin.
  // Cette fonction est un stub pour un éventuel batch upload.
  payload.logger.info(
    '[seed] medias : upload différé par les autres scripts (équipe, groupes, annonces)',
  )
  return []
}
