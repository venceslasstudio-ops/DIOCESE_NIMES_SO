'use server'

import { revalidateTag } from 'next/cache'
import { redirect } from 'next/navigation'
import { z } from 'zod'

import { recordAuditLog } from '@/lib/audit/record'
import { getCurrentUser } from '@/lib/auth/get-current-user'
import { createServerClient } from '@/lib/supabase/server'

const DecisionSchema = z.enum([
  'keep', // garder le contenu (ticket rejeté)
  'hide', // masquer (annonce → archived, ticket résolu)
  'warn', // avertir l'auteur (note interne, ticket résolu)
  'delete_content', // supprimer l'annonce → archived, ticket résolu
])

const FormSchema = z.object({
  ticketId: z.coerce.number().int().positive(),
  decision: DecisionSchema,
  note: z.string().max(1000).optional().default(''),
})

export async function resolveSignalementAction(formData: FormData): Promise<void> {
  const raw = {
    ticketId: String(formData.get('ticketId') ?? ''),
    decision: String(formData.get('decision') ?? ''),
    note: String(formData.get('note') ?? ''),
  }
  const parsed = FormSchema.safeParse(raw)
  if (!parsed.success) {
    const msg = parsed.error.issues[0]?.message ?? 'Décision invalide.'
    redirect(`/moderation/signalements/${raw.ticketId}?error=${encodeURIComponent(msg)}`)
  }

  const user = await getCurrentUser()
  if (!user || !user.payloadId) {
    redirect('/login')
  }
  const isAuthorized = user.role === 'super' || user.role === 'pretre' || user.role === 'moderateur'
  if (!isAuthorized) {
    redirect(
      `/moderation/signalements/${String(parsed.data.ticketId)}?error=${encodeURIComponent(
        'Action réservée aux modérateurs.',
      )}`,
    )
  }

  const supabase = await createServerClient()

  const { data: ticket, error: ticketErr } = await supabase
    .from('moderation_tickets')
    .select('id, type, target_id, statut')
    .eq('id', parsed.data.ticketId)
    .maybeSingle()

  if (ticketErr || !ticket) {
    redirect(
      `/moderation/signalements/${String(parsed.data.ticketId)}?error=${encodeURIComponent(
        'Ticket introuvable.',
      )}`,
    )
  }

  const t = ticket as {
    id: number
    type: 'commentaire' | 'annonce' | null
    target_id: string | null
    statut: string | null
  }

  // Détermine le statut final du ticket selon la décision
  const ticketStatut: 'resolu' | 'rejete' = parsed.data.decision === 'keep' ? 'rejete' : 'resolu'

  // Side-effect : si "hide" ou "delete_content" et target = annonce → archive l'annonce
  if (
    (parsed.data.decision === 'hide' || parsed.data.decision === 'delete_content') &&
    t.type === 'annonce' &&
    t.target_id
  ) {
    const targetAnnonceId = parseInt(t.target_id, 10)
    if (!Number.isNaN(targetAnnonceId)) {
      const { error: annonceErr } = await supabase
        .from('annonces')
        .update({ statut: 'archived', _status: 'draft' })
        .eq('id', targetAnnonceId)
      if (annonceErr) {
        // eslint-disable-next-line no-console
        console.error('[contrib/resolveSignalement] annonce archive error', annonceErr.message)
      } else {
        await recordAuditLog({
          acteurId: user.id,
          action: 'annonce.archive_by_moderation',
          cible: { type: 'annonce', id: targetAnnonceId },
          details: { ticketId: parsed.data.ticketId, decision: parsed.data.decision },
        })
        revalidateTag('annonces')
        revalidateTag(`annonce:${String(targetAnnonceId)}`)
      }
    }
  }
  // TODO décision "warn" : envoie de notification à l'auteur — Phase 3b-4.
  // TODO décision "suspend" : nécessite colonne `suspended_until` côté DB (absente
  // du schéma actuel — voir get-moderation.ts). Mock pour l'instant.

  // Update ticket
  const updatePayload: Record<string, unknown> = {
    statut: ticketStatut,
    traite_par_id: user.payloadId,
  }
  if (parsed.data.note.trim().length > 0) {
    updatePayload.note_moderateur = parsed.data.note.trim()
  }
  const { error: updateErr } = await supabase
    .from('moderation_tickets')
    .update(updatePayload)
    .eq('id', parsed.data.ticketId)

  if (updateErr) {
    // eslint-disable-next-line no-console
    console.error('[contrib/resolveSignalement] ticket update error', updateErr.message)
    redirect(
      `/moderation/signalements/${String(parsed.data.ticketId)}?error=${encodeURIComponent(
        'Erreur lors de la mise à jour du ticket.',
      )}`,
    )
  }

  await recordAuditLog({
    acteurId: user.id,
    action: 'moderation.resolve',
    cible: { type: 'moderation-ticket', id: parsed.data.ticketId },
    details: {
      decision: parsed.data.decision,
      ticketType: t.type,
      targetId: t.target_id,
      hasNote: parsed.data.note.trim().length > 0,
    },
  })

  revalidateTag('moderation')

  redirect('/moderation/signalements')
}
