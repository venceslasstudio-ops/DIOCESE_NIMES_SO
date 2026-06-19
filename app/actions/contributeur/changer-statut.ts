'use server'

import { getPayload } from 'payload'
import config from '@payload-config'
import { revalidatePath } from 'next/cache'

import { getCurrentUser } from '@/lib/auth/getCurrentUser'
import { TYPE_CONFIG, type ContenuType } from '@/lib/contributeur/contenu-config'
import { logger } from '@/lib/logger'
import type { Utilisateur } from '@/payload-types'

export type StatutAction = 'publish' | 'unpublish'

export interface ChangerStatutResult {
  ok: boolean
  /** Statut réellement appliqué (peut être 'review' si modération requise). */
  newStatut?: 'published' | 'review' | 'draft'
  error?: string
}

/** Types dont le statut suit le modèle draft → review → published (B6).
 *  `mission` (statut ouverte/fermée) est exclu : pas de mutation par ligne. */
const MUTABLE_TYPES: ContenuType[] = ['annonce', 'evenement', 'homelie', 'vie-paroisse', 'groupe']

/**
 * Change le statut d'un contenu depuis la liste /c/contenu (B6, audit
 * 2026-06-19), en RESPECTANT le workflow de modération : un prêtre / super-admin
 * publie directement, un contributeur soumet en relecture (`review`).
 * `payload.update` (overrideAccess:false + user) applique l'access control de
 * la collection ET déclenche ses hooks (modération, notifications) comme une
 * publication normale.
 */
export async function changerStatutContenu(
  type: ContenuType,
  id: number,
  action: StatutAction,
): Promise<ChangerStatutResult> {
  try {
    if (!MUTABLE_TYPES.includes(type)) {
      return { ok: false, error: 'Ce type de contenu se gère depuis sa page dédiée.' }
    }

    const user = await getCurrentUser()
    if (!user) {
      return { ok: false, error: 'Vous devez être connecté.' }
    }
    const role: Utilisateur['role'] = user.role
    const canPublishDirect = role === 'pretre' || role === 'super-admin'
    if (!canPublishDirect && role !== 'contributeur') {
      return { ok: false, error: 'Votre rôle ne permet pas cette action.' }
    }

    let newStatut: 'published' | 'review' | 'draft'
    if (action === 'unpublish') {
      newStatut = 'draft'
    } else if (type === 'groupe') {
      newStatut = 'published' // groupes : pas de workflow review (prêtre-only)
    } else {
      newStatut = canPublishDirect ? 'published' : 'review'
    }

    const payload = await getPayload({ config })
    const collection = TYPE_CONFIG[type].collection

    await payload.update({
      collection,
      id,
      data: { statut: newStatut },
      user,
      overrideAccess: false,
    })

    revalidatePath('/c/contenu')
    return { ok: true, newStatut }
  } catch (err) {
    const message =
      err instanceof Error && err.message
        ? err.message
        : 'Le changement de statut a échoué. Réessayez.'
    logger.warn({ op: 'c.changerStatut', type, id, action, error: message }, message)
    return { ok: false, error: 'Action impossible (droits insuffisants ou contenu introuvable).' }
  }
}
