import type { CollectionAfterChangeHook } from 'payload'

import { logger } from '@/lib/logger'
import type { Homelie } from '@/payload-types'

/**
 * afterChange Homelies — transcription automatique de l'audio via Groq
 * (Whisper large-v3-turbo) quand le champ `transcript` est vide.
 *
 * Fire-and-forget : un échec de transcription ne casse JAMAIS la sauvegarde.
 * Anti-boucle : le `payload.update` de la transcription passe
 * `context.skipTranscriptionHook` (même pattern que les hooks notify*).
 * Sans GROQ_API_KEY, la lib log un skip propre et la saisie reste manuelle.
 */
export const transcribeHomelie: CollectionAfterChangeHook<Homelie> = ({ doc, req }) => {
  // Anti-boucle — l'update écrit par la transcription ne se redéclenche pas.
  // eslint-disable-next-line @typescript-eslint/no-unnecessary-condition
  if (req?.context?.skipTranscriptionHook) return

  void import('@/lib/transcription/transcribe-homelie')
    .then(({ maybeTranscribeHomelie }) => maybeTranscribeHomelie(req.payload, doc))
    .catch((err: unknown) => {
      logger.error({ err, homelie: doc.id }, 'Erreur transcription automatique homélie')
    })
}
