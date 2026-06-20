'use server'

import { revalidatePath, revalidateTag } from 'next/cache'
import { getPayload } from 'payload'
import config from '@payload-config'

import { getCurrentUser } from '@/lib/auth/getCurrentUser'
import { MODERATION_CACHE_TAG } from '@/lib/contributeur/moderation-data'
import { createAdminClient } from '@/lib/supabase/server'
import { getLogger } from '@/lib/logger'
import type { Utilisateur } from '@/payload-types'

const logger = getLogger({ requestId: 'system', route: 'c-moderation-actions' })

const MODERATION_ROLES: Utilisateur['role'][] = ['moderateur', 'pretre', 'super-admin']

export interface ActionResult {
  ok: boolean
  error?: string
}

/**
 * Garde des server actions de l'inbox. En dev, l'absence de session est
 * tolérée (fallback visuel `?role=`, aligné sur requireModerationAccess).
 */
async function getModerator(): Promise<{ user: Utilisateur | null; error?: string }> {
  const user = await getCurrentUser()
  if (user && MODERATION_ROLES.includes(user.role)) return { user }
  if (!user && process.env.NODE_ENV !== 'production') return { user: null }
  return {
    user: null,
    error: user
      ? 'Votre rôle ne permet pas de modérer ce contenu.'
      : 'Veuillez vous reconnecter pour modérer.',
  }
}

/**
 * Approuve ou refuse une intention de prière en attente.
 * Mêmes transitions que la collection `intentions-priere`
 * (pending → approved | rejected) ; les hooks Payload (notifications,
 * feuille paroissiale) s'exécutent normalement.
 */
export async function moderateIntention(
  id: number,
  decision: 'approve' | 'reject',
): Promise<ActionResult> {
  const { user, error } = await getModerator()
  if (error) return { ok: false, error }

  try {
    const payload = await getPayload({ config })
    await payload.update({
      collection: 'intentions-priere',
      id,
      data: { statut: decision === 'approve' ? 'approved' : 'rejected' },
      overrideAccess: true,
      ...(user ? { user } : {}),
    })
    logger.info(
      { moderatorId: user?.id ?? 'dev', intentionId: id, decision },
      'moderation.intention.decided',
    )
    revalidateTag(MODERATION_CACHE_TAG)
    revalidatePath('/c/moderation')
    return { ok: true }
  } catch (err) {
    logger.error({ err, intentionId: id }, 'moderation.intention.error')
    return { ok: false, error: "L'intention n'a pas pu être mise à jour. Réessayez." }
  }
}

/**
 * Annule un refus d'intention (M3 — undo). Repasse `rejected → pending`
 * afin que l'intention réapparaisse dans la file de modération. Idempotent
 * du point de vue de l'UI : si déjà ré-approuvée ailleurs, l'update reste
 * sans effet visible côté file.
 */
export async function undoModerateIntention(id: number): Promise<ActionResult> {
  const { user, error } = await getModerator()
  if (error) return { ok: false, error }

  try {
    const payload = await getPayload({ config })
    await payload.update({
      collection: 'intentions-priere',
      id,
      data: { statut: 'pending' },
      overrideAccess: true,
      ...(user ? { user } : {}),
    })
    logger.info({ moderatorId: user?.id ?? 'dev', intentionId: id }, 'moderation.intention.undo')
    revalidateTag(MODERATION_CACHE_TAG)
    revalidatePath('/c/moderation')
    return { ok: true }
  } catch (err) {
    logger.error({ err, intentionId: id }, 'moderation.intention.undo.error')
    return { ok: false, error: "L'annulation n'a pas pu être appliquée. Réessayez." }
  }
}

/**
 * Garde ou supprime un commentaire retenu par le filtre automatique.
 * Même logique que POST /api/admin/moderation/commentaires/action :
 * keep → is_flagged=false ; delete → soft delete (deleted_at).
 */
export async function moderateComment(
  id: string,
  decision: 'keep' | 'delete',
): Promise<ActionResult> {
  const { user, error } = await getModerator()
  if (error) return { ok: false, error }

  try {
    const supabase = createAdminClient()
    const patch =
      decision === 'keep' ? { is_flagged: false } : { deleted_at: new Date().toISOString() }
    const { error: dbError } = await supabase
      .from('annonce_commentaires')
      .update(patch)
      .eq('id', id)
    if (dbError) throw dbError

    logger.info(
      { moderatorId: user?.id ?? 'dev', commentId: id, decision },
      decision === 'keep' ? 'moderation.comment.approved' : 'moderation.comment.removed',
    )
    revalidateTag(MODERATION_CACHE_TAG)
    revalidatePath('/c/moderation')
    return { ok: true }
  } catch (err) {
    logger.error({ err, commentId: id }, 'moderation.comment.error')
    return { ok: false, error: "Le commentaire n'a pas pu être traité. Réessayez." }
  }
}

/**
 * Annule une suppression de commentaire (M3 — undo). Lève le soft delete
 * (`deleted_at = null`) et re-signale le commentaire pour qu'il revienne
 * dans la file de modération, état d'avant l'action destructive.
 */
export async function undoModerateComment(id: string): Promise<ActionResult> {
  const { user, error } = await getModerator()
  if (error) return { ok: false, error }

  try {
    const supabase = createAdminClient()
    const { error: dbError } = await supabase
      .from('annonce_commentaires')
      .update({ deleted_at: null, is_flagged: true })
      .eq('id', id)
    if (dbError) throw dbError

    logger.info({ moderatorId: user?.id ?? 'dev', commentId: id }, 'moderation.comment.undo')
    revalidateTag(MODERATION_CACHE_TAG)
    revalidatePath('/c/moderation')
    return { ok: true }
  } catch (err) {
    logger.error({ err, commentId: id }, 'moderation.comment.undo.error')
    return { ok: false, error: "L'annulation n'a pas pu être appliquée. Réessayez." }
  }
}
