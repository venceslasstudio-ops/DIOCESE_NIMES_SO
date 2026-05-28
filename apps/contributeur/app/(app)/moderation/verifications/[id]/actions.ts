'use server'

import { revalidateTag } from 'next/cache'
import { redirect } from 'next/navigation'
import { z } from 'zod'

import { recordAuditLog } from '@/lib/audit/record'
import { getCurrentUser } from '@/lib/auth/get-current-user'
import { createServerClient } from '@/lib/supabase/server'

const FormSchema = z.object({
  userId: z.coerce.number().int().positive(),
  decision: z.enum(['verify', 'reject']),
})

export async function verifyUserAction(formData: FormData): Promise<void> {
  const raw = {
    userId: String(formData.get('userId') ?? ''),
    decision: String(formData.get('decision') ?? 'verify'),
  }
  const parsed = FormSchema.safeParse(raw)
  if (!parsed.success) {
    redirect(
      `/moderation/verifications?error=${encodeURIComponent(parsed.error.issues[0]?.message ?? 'Erreur')}`,
    )
  }

  const me = await getCurrentUser()
  if (!me || !me.payloadId) redirect('/login')
  const isAuthorized = me.role === 'super' || me.role === 'pretre' || me.role === 'moderateur'
  if (!isAuthorized) {
    redirect(
      `/moderation/verifications?error=${encodeURIComponent('Action réservée aux modérateurs.')}`,
    )
  }

  const supabase = await createServerClient()

  // Récupère l'état actuel pour audit log
  const { data: target, error: fetchErr } = await supabase
    .from('utilisateurs')
    .select('id, role, verifie, archived')
    .eq('id', parsed.data.userId)
    .maybeSingle()
  if (fetchErr || !target) {
    redirect(`/moderation/verifications?error=${encodeURIComponent('Utilisateur introuvable.')}`)
  }

  const t = target as {
    id: number
    role: string | null
    verifie: boolean | null
    archived: boolean | null
  }

  if (parsed.data.decision === 'verify') {
    // Si l'utilisateur est encore en rôle `utilisateur`, on le promeut à
    // `utilisateur-verifie`. Sinon on respecte le rôle existant et on flag
    // `verifie=true`.
    const updatePayload: Record<string, unknown> = { verifie: true }
    if (t.role === 'utilisateur' || !t.role) {
      updatePayload.role = 'utilisateur-verifie'
    }
    const { error: updateErr } = await supabase
      .from('utilisateurs')
      .update(updatePayload)
      .eq('id', parsed.data.userId)
    if (updateErr) {
      // eslint-disable-next-line no-console
      console.error('[contrib/verifyUser] update error', updateErr.message)
      redirect(
        `/moderation/verifications?error=${encodeURIComponent('Erreur lors de la mise à jour.')}`,
      )
    }
    await recordAuditLog({
      acteurId: me.id,
      action: 'utilisateur.verify',
      cible: { type: 'utilisateur', id: parsed.data.userId },
      details: { fromRole: t.role, toRole: updatePayload.role ?? t.role, fromVerifie: t.verifie },
    })
  } else {
    // Refus : on archive le compte pour qu'il sorte de la file. Pas de
    // suppression — l'utilisateur peut redemander la vérification plus tard.
    const { error: updateErr } = await supabase
      .from('utilisateurs')
      .update({ archived: true, archived_at: new Date().toISOString() })
      .eq('id', parsed.data.userId)
    if (updateErr) {
      // eslint-disable-next-line no-console
      console.error('[contrib/verifyUser] reject error', updateErr.message)
      redirect(
        `/moderation/verifications?error=${encodeURIComponent('Erreur lors de la mise à jour.')}`,
      )
    }
    await recordAuditLog({
      acteurId: me.id,
      action: 'utilisateur.verify_reject',
      cible: { type: 'utilisateur', id: parsed.data.userId },
      details: { fromRole: t.role },
    })
  }

  revalidateTag('utilisateurs')
  revalidateTag('equipe')

  redirect('/moderation/verifications')
}
