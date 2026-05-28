'use server'

import { revalidateTag } from 'next/cache'
import { redirect } from 'next/navigation'
import { z } from 'zod'

import { recordAuditLog } from '@/lib/audit/record'
import { getCurrentUser } from '@/lib/auth/get-current-user'
import { createServerClient } from '@/lib/supabase/server'

const FormSchema = z.object({
  userId: z.coerce.number().int().positive(),
})

/**
 * Lève la suspension d'un compte utilisateur.
 *
 * ⚠ Limitation DB : les colonnes `suspended_until` et `warnings_count` ne sont
 * pas présentes dans le schéma Payload (`migrations/20260510_071010.json`). Le
 * UPDATE qui les vise est tenté en best-effort ; si Postgres rejette (colonne
 * inconnue), on log et on continue avec l'audit log uniquement. À durcir quand
 * la migration `utilisateurs_suspension_cols.sql` aura été appliquée.
 */
export async function liftSuspensionAction(formData: FormData): Promise<void> {
  const parsed = FormSchema.safeParse({ userId: String(formData.get('userId') ?? '') })
  if (!parsed.success) {
    redirect('/moderation/suspendus?error=' + encodeURIComponent('Utilisateur invalide.'))
  }

  const me = await getCurrentUser()
  if (!me || !me.payloadId) redirect('/login')
  const isAuthorized = me.role === 'super' || me.role === 'pretre' || me.role === 'moderateur'
  if (!isAuthorized) {
    redirect(
      '/moderation/suspendus?error=' + encodeURIComponent('Action réservée aux modérateurs.'),
    )
  }

  const supabase = await createServerClient()

  // Best-effort : on tente d'effacer `suspended_until`. Si la colonne n'existe
  // pas, on swallow l'erreur et on log l'intention quand-même.
  const { error } = await supabase
    .from('utilisateurs')
    .update({ suspended_until: null })
    .eq('id', parsed.data.userId)
  if (error) {
    // eslint-disable-next-line no-console
    console.warn(
      '[contrib/liftSuspension] update suspended_until failed (column may not exist) — falling back to audit log only',
      error.message,
    )
  }

  await recordAuditLog({
    acteurId: me.id,
    action: 'utilisateur.suspension_lift',
    cible: { type: 'utilisateur', id: parsed.data.userId },
    details: { dbUpdateOk: !error, error: error?.message ?? null },
  })

  revalidateTag('utilisateurs')
  revalidateTag('moderation')

  redirect('/moderation/suspendus')
}
