'use server'

import { revalidateTag } from 'next/cache'
import { redirect } from 'next/navigation'
import { z } from 'zod'

import { recordAuditLog } from '@/lib/audit/record'
import { getCurrentUser } from '@/lib/auth/get-current-user'
import { createServerClient } from '@/lib/supabase/server'

const IdSchema = z.coerce.number().int().positive()

type AnnonceActionState = {
  ok: boolean
  error: string | null
}

type Outcome = { kind: 'redirect'; to: string } | { kind: 'state'; state: AnnonceActionState }

/** Wrapper commun pour les transitions de statut. */
async function transitionAnnonce(
  rawId: FormDataEntryValue | null,
  toStatut: 'published' | 'review' | 'archived' | 'draft',
  action: string,
  options?: { requireAdminOrModerator?: boolean; redirectTo?: string },
): Promise<Outcome> {
  const parsed = IdSchema.safeParse(rawId)
  if (!parsed.success) {
    return { kind: 'state', state: { ok: false, error: 'Identifiant invalide.' } }
  }
  const id = parsed.data

  const user = await getCurrentUser()
  if (!user || !user.payloadId) {
    return { kind: 'state', state: { ok: false, error: 'Vous devez être connecté.' } }
  }
  const isAdmin = user.role === 'super' || user.role === 'pretre'
  const isModerateur = user.role === 'moderateur'

  if (options?.requireAdminOrModerator && !isAdmin && !isModerateur) {
    return {
      kind: 'state',
      state: { ok: false, error: 'Action réservée aux modérateurs/prêtres.' },
    }
  }

  const supabase = await createServerClient()

  // Récupère le statut actuel pour audit log + autorisation fine.
  const { data: existing, error: fetchErr } = await supabase
    .from('annonces')
    .select('id, statut, auteur_id, paroisse_id, published_at')
    .eq('id', id)
    .maybeSingle()

  if (fetchErr || !existing) {
    return {
      kind: 'state',
      state: { ok: false, error: 'Annonce introuvable.' },
    }
  }

  const row = existing as {
    id: number
    statut: string | null
    auteur_id: number | null
    paroisse_id: number | null
    published_at: string | null
  }

  // Auteur peut archiver son propre brouillon. Sinon admin/modérateur requis.
  const isOwner = row.auteur_id === user.payloadId
  if (!isAdmin && !isModerateur && !isOwner) {
    return {
      kind: 'state',
      state: { ok: false, error: "Vous n'êtes pas l'auteur de cette annonce." },
    }
  }

  const updatePayload: Record<string, unknown> = {
    statut: toStatut,
    _status: toStatut === 'published' ? 'published' : 'draft',
  }
  if (toStatut === 'published' && !row.published_at) {
    updatePayload.published_at = new Date().toISOString()
  }

  const { error: updateErr } = await supabase.from('annonces').update(updatePayload).eq('id', id)

  if (updateErr) {
    // eslint-disable-next-line no-console
    console.error('[contrib/annonce-action] update error', updateErr.message)
    return {
      kind: 'state',
      state: { ok: false, error: 'Erreur DB. Réessayez dans un instant.' },
    }
  }

  await recordAuditLog({
    acteurId: user.id,
    action,
    cible: { type: 'annonce', id },
    details: {
      from: row.statut ?? 'unknown',
      to: toStatut,
      role: user.role,
    },
  })

  revalidateTag('annonces')
  revalidateTag(`annonce:${String(id)}`)

  if (options?.redirectTo) {
    return { kind: 'redirect', to: options.redirectTo }
  }
  return { kind: 'state', state: { ok: true, error: null } }
}

export async function publishAnnonceAction(formData: FormData): Promise<void> {
  const outcome = await transitionAnnonce(formData.get('id'), 'published', 'annonce.publish', {
    requireAdminOrModerator: true,
  })
  if (outcome.kind === 'state' && outcome.state.error) {
    // En cas d'erreur on remonte via redirect avec un paramètre — pas de useActionState
    // sur ces boutons inline pour rester simple. L'UX d'erreur reste basique : la page
    // est rechargée par revalidate sur succès.
    redirect(
      `/contenu/annonces/${String(formData.get('id'))}?error=${encodeURIComponent(outcome.state.error)}`,
    )
  }
  redirect(`/contenu/annonces/${String(formData.get('id'))}`)
}

export async function rejectAnnonceAction(formData: FormData): Promise<void> {
  const outcome = await transitionAnnonce(formData.get('id'), 'draft', 'annonce.reject', {
    requireAdminOrModerator: true,
  })
  if (outcome.kind === 'state' && outcome.state.error) {
    redirect(
      `/contenu/annonces/${String(formData.get('id'))}?error=${encodeURIComponent(outcome.state.error)}`,
    )
  }
  redirect(`/contenu/annonces/${String(formData.get('id'))}`)
}

export async function archiveAnnonceAction(formData: FormData): Promise<void> {
  const outcome = await transitionAnnonce(formData.get('id'), 'archived', 'annonce.archive')
  if (outcome.kind === 'state' && outcome.state.error) {
    redirect(
      `/contenu/annonces/${String(formData.get('id'))}?error=${encodeURIComponent(outcome.state.error)}`,
    )
  }
  redirect(`/contenu/annonces`)
}

export async function submitAnnonceForReviewAction(formData: FormData): Promise<void> {
  // Contributeur : passe un brouillon en revue. L'auteur peut le faire sans
  // être admin/modérateur — c'est la transition souhaitée pour son propre draft.
  const outcome = await transitionAnnonce(formData.get('id'), 'review', 'annonce.submit_review')
  if (outcome.kind === 'state' && outcome.state.error) {
    redirect(
      `/contenu/annonces/${String(formData.get('id'))}?error=${encodeURIComponent(outcome.state.error)}`,
    )
  }
  redirect(`/contenu/annonces/${String(formData.get('id'))}`)
}
