'use server'

import { z } from 'zod'
import { createServerClient, createAdminClient } from '@/lib/supabase/server'
import { getPayload } from 'payload'
import config from '@payload-config'
import { getBadwordList } from '@/lib/moderation/get-badword-list'
import { checkBadwords } from '@/lib/moderation/badword-filter'
import { logger } from '@/lib/logger'
import { checkKVRateLimit } from '@/lib/rate-limit/kv'

// ─── Input sanitization ────────────────────────────────────────────────
function sanitizeContenu(raw: string): string {
  // Strip HTML tags and decode entities to space
  const stripped = raw.replace(/<[^>]*>/g, '').replace(/&[^;]+;/g, ' ')
  // Normalize unicode NFC
  const normalized = stripped.normalize('NFC')
  // Remove control characters (keep \t \n \r)
  const noControl = normalized.replace(/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F-\x9F]/g, '')
  // Collapse 3+ consecutive whitespace (anti-spam padding)
  const collapsed = noControl.replace(/\s{3,}/g, '  ').trim()
  return collapsed
}

// ─── Zod schemas ──────────────────────────────────────────────────────
const AddSchema = z.object({
  annonceId: z.string().min(1),
  contenu: z.string().min(1).max(500),
})

const EditSchema = z.object({
  commentId: z.uuid(),
  contenu: z.string().min(1).max(500),
})

const DeleteSchema = z.object({
  commentId: z.uuid(),
})

// ─── Result type ──────────────────────────────────────────────────────
export type CommentActionResult =
  | { ok: true }
  | { ok: false; error: string; status: 400 | 401 | 429 | 500 }

// ─── addComment ───────────────────────────────────────────────────────
export async function addComment(input: unknown): Promise<CommentActionResult> {
  const supabase = await createServerClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    return { ok: false, error: 'Vous devez être connecté pour commenter.', status: 401 }
  }

  const { allowed, retryAfterSeconds } = await checkKVRateLimit(user.id, 5, 60, 'comment-min')
  if (!allowed) {
    return {
      ok: false,
      error: `Trop de commentaires. Réessayez dans ${String(retryAfterSeconds)} seconde${retryAfterSeconds > 1 ? 's' : ''}.`,
      status: 429,
    }
  }

  const parsed = AddSchema.safeParse(input)
  if (!parsed.success) {
    return { ok: false, error: 'Données invalides.', status: 400 }
  }

  const { annonceId, contenu: rawContenu } = parsed.data
  const contenu = sanitizeContenu(rawContenu)

  if (contenu.length === 0) {
    return { ok: false, error: 'Le commentaire est vide après nettoyage.', status: 400 }
  }
  if (contenu.length > 500) {
    return { ok: false, error: 'Commentaire trop long (max 500 caractères).', status: 400 }
  }

  // Anti-spam : duplicate detection — same content within 5 min
  const { data: duplicate } = await supabase
    .from('annonce_commentaires')
    .select('id')
    .eq('user_id', user.id)
    .eq('contenu', contenu)
    .gt('created_at', new Date(Date.now() - 5 * 60 * 1000).toISOString())
    .limit(1)
    .maybeSingle()

  if (duplicate) {
    return {
      ok: false,
      error: 'Commentaire identique déjà publié dans les 5 dernières minutes.',
      status: 400,
    }
  }

  const payload = await getPayload({ config })
  const badwordsList = await getBadwordList(payload)
  const { hasBadword, matches } = checkBadwords(contenu, badwordsList)

  const { error } = await supabase.from('annonce_commentaires').insert({
    annonce_id: annonceId,
    user_id: user.id,
    contenu,
    is_flagged: hasBadword,
  })

  if (error) {
    return { ok: false, error: 'Erreur lors de la publication du commentaire.', status: 500 }
  }

  if (hasBadword) {
    logger.info(
      {
        type: 'commentaire',
        targetId: 'new', // Would need the inserted ID if we select it
        matchCount: matches.length,
      },
      'Contenu auto-flaggé (commentaire)',
    )
  }

  return { ok: true }
}

// ─── editComment ──────────────────────────────────────────────────────
export async function editComment(input: unknown): Promise<CommentActionResult> {
  const supabase = await createServerClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    return { ok: false, error: 'Non authentifié.', status: 401 }
  }

  const parsed = EditSchema.safeParse(input)
  if (!parsed.success) {
    return { ok: false, error: 'Données invalides.', status: 400 }
  }

  const { commentId, contenu: rawContenu } = parsed.data
  const contenu = sanitizeContenu(rawContenu)

  if (contenu.length === 0 || contenu.length > 500) {
    return { ok: false, error: 'Contenu invalide (1–500 caractères requis).', status: 400 }
  }

  const payload = await getPayload({ config })
  const badwordsList = await getBadwordList(payload)
  const { hasBadword, matches } = checkBadwords(contenu, badwordsList)

  // RLS UPDATE policy enforces 5-min window — if the row is filtered out,
  // Supabase returns null data without an error (0 rows updated).
  const { data, error } = await supabase
    .from('annonce_commentaires')
    .update({
      contenu,
      edited_at: new Date().toISOString(),
      is_flagged: hasBadword,
    })
    .eq('id', commentId)
    .eq('user_id', user.id)
    .select('id')
    .maybeSingle()

  if (error) {
    return { ok: false, error: 'Erreur lors de la modification.', status: 500 }
  }
  if (!data) {
    return {
      ok: false,
      error: 'Ce commentaire ne peut plus être modifié (fenêtre de 5 min dépassée).',
      status: 400,
    }
  }

  if (hasBadword) {
    logger.info(
      {
        type: 'commentaire',
        targetId: data.id,
        matchCount: matches.length,
      },
      'Contenu auto-flaggé (commentaire modifié)',
    )
  }

  return { ok: true }
}

// ─── softDeleteComment ────────────────────────────────────────────────
export async function softDeleteComment(input: unknown): Promise<CommentActionResult> {
  const supabase = await createServerClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    return { ok: false, error: 'Non authentifié.', status: 401 }
  }

  const parsed = DeleteSchema.safeParse(input)
  if (!parsed.success) {
    return { ok: false, error: 'Données invalides.', status: 400 }
  }

  // Soft-delete via le client admin (service_role → bypass RLS, donc pas besoin
  // d'une fonction SECURITY DEFINER exposée en RPC). L'appartenance est garantie
  // par le `user_id = user.id` ci-dessous, et `deleted_at IS NULL` évite les
  // doubles suppressions — mêmes garanties que l'ancienne fonction SQL.
  const admin = createAdminClient()
  const { data: deleted, error } = await admin
    .from('annonce_commentaires')
    .update({ deleted_at: new Date().toISOString() })
    .eq('id', parsed.data.commentId)
    .eq('user_id', user.id)
    .is('deleted_at', null)
    .select('id')

  if (error) {
    return { ok: false, error: 'Impossible de supprimer ce commentaire.', status: 500 }
  }

  // Aucune ligne touchée → introuvable, déjà supprimé, ou pas le propriétaire.
  if (deleted.length === 0) {
    return {
      ok: false,
      error: "Ce commentaire est introuvable ou vous n'êtes pas autorisé à le supprimer.",
      status: 400,
    }
  }

  return { ok: true }
}
