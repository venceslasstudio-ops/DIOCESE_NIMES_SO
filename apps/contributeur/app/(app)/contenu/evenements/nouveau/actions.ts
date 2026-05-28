'use server'

import { revalidateTag } from 'next/cache'
import { redirect } from 'next/navigation'
import { z } from 'zod'

import { recordAuditLog } from '@/lib/audit/record'
import { getCurrentUser } from '@/lib/auth/get-current-user'
import { createServerClient } from '@/lib/supabase/server'
import type { LexicalRoot } from '@/lib/supabase/types'

import { initialCreateEvenementState, type CreateEvenementState } from './state'

function slugify(input: string): string {
  return input
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80)
}

function plainTextToLexical(raw: string): LexicalRoot | null {
  if (!raw.trim()) return null
  const paragraphs = raw
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l.length > 0)
  return {
    root: {
      type: 'root',
      children: paragraphs.map((text) => ({
        type: 'paragraph',
        children: [{ type: 'text', text, format: 0 }],
      })),
    },
  }
}

const CategorieSchema = z.enum([
  'messe',
  'messe-speciale',
  'annulation-messe',
  'catechese',
  'reunion',
  'kermesse',
  'pelerinage',
  'concert',
  'formation',
  'adoration',
  'autre',
])

const CreateEvenementSchema = z
  .object({
    titre: z
      .string()
      .min(3, 'Le titre doit faire au moins 3 caractères.')
      .max(120, 'Le titre ne peut pas dépasser 120 caractères.'),
    description: z.string().max(20_000).optional().default(''),
    dateDebut: z
      .string()
      .min(1, 'La date de début est requise.')
      .refine((s) => !Number.isNaN(new Date(s).getTime()), 'Date de début invalide.'),
    dateFin: z
      .string()
      .optional()
      .default('')
      .refine((s) => !s || !Number.isNaN(new Date(s).getTime()), 'Date de fin invalide.'),
    categorie: CategorieSchema,
    lieu: z.string().max(200).optional().default(''),
    paroisseIds: z
      .array(z.coerce.number().int().positive())
      .min(1, 'Sélectionnez au moins une paroisse.'),
    intent: z.enum(['draft', 'publish']).default('draft'),
  })
  .superRefine((val, ctx) => {
    if (val.dateFin && val.dateFin.length > 0) {
      const start = new Date(val.dateDebut).getTime()
      const end = new Date(val.dateFin).getTime()
      if (end < start) {
        ctx.addIssue({
          code: 'custom',
          path: ['dateFin'],
          message: 'La date de fin doit être postérieure ou égale au début.',
        })
      }
    }
  })

export async function createEvenementAction(
  _prev: CreateEvenementState,
  formData: FormData,
): Promise<CreateEvenementState> {
  const raw = {
    titre: String(formData.get('titre') ?? '').trim(),
    description: String(formData.get('description') ?? ''),
    dateDebut: String(formData.get('dateDebut') ?? ''),
    dateFin: String(formData.get('dateFin') ?? ''),
    categorie: String(formData.get('categorie') ?? 'reunion'),
    lieu: String(formData.get('lieu') ?? '').trim(),
    paroisseIds: formData.getAll('paroisseIds').map((v) => String(v)),
    intent: String(formData.get('intent') ?? 'draft'),
  }

  const parsed = CreateEvenementSchema.safeParse(raw)
  if (!parsed.success) {
    const fieldErrors: CreateEvenementState['fieldErrors'] = {}
    for (const issue of parsed.error.issues) {
      const key = issue.path[0] as keyof CreateEvenementState['fieldErrors']
      if (key && !fieldErrors[key]) fieldErrors[key] = issue.message
    }
    return {
      ok: false,
      error: null,
      fieldErrors,
      values: { ...initialCreateEvenementState.values, ...raw } as CreateEvenementState['values'],
    }
  }

  const user = await getCurrentUser()
  if (!user || !user.payloadId) {
    return {
      ok: false,
      error: 'Vous devez être connecté pour créer un événement.',
      fieldErrors: {},
      values: parsed.data as unknown as CreateEvenementState['values'],
    }
  }

  const isAdmin = user.role === 'super' || user.role === 'pretre'

  if (!isAdmin) {
    // Contributeur : toutes les paroisses sélectionnées doivent être dans son scope.
    const allowed = new Set(user.paroisseIds)
    const invalid = parsed.data.paroisseIds.find((id) => !allowed.has(id))
    if (invalid !== undefined) {
      return {
        ok: false,
        error: null,
        fieldErrors: { paroisseIds: 'Une paroisse sélectionnée est hors de votre périmètre.' },
        values: parsed.data as unknown as CreateEvenementState['values'],
      }
    }
  }

  const wantsPublish = parsed.data.intent === 'publish'
  const dbStatut: 'draft' | 'published' = wantsPublish && isAdmin ? 'published' : 'draft'

  const supabase = await createServerClient()

  const slug = `${slugify(parsed.data.titre)}-${Date.now().toString(36)}` || null
  const description = plainTextToLexical(parsed.data.description)

  const insertPayload: Record<string, unknown> = {
    titre: parsed.data.titre,
    slug,
    description,
    date_debut: new Date(parsed.data.dateDebut).toISOString(),
    date_fin: parsed.data.dateFin ? new Date(parsed.data.dateFin).toISOString() : null,
    lieu: parsed.data.lieu || null,
    categorie: parsed.data.categorie,
    statut: dbStatut,
    _status: dbStatut === 'published' ? 'published' : 'draft',
  }

  const { data, error } = await supabase
    .from('evenements')
    .insert(insertPayload)
    .select('id')
    .single()

  if (error || !data) {
    // eslint-disable-next-line no-console
    console.error('[contrib/createEvenement] insert error', error?.message)
    return {
      ok: false,
      error: "Impossible d'enregistrer l'événement. Réessayez dans un instant.",
      fieldErrors: {},
      values: parsed.data as unknown as CreateEvenementState['values'],
    }
  }

  const newId = (data as { id: number }).id

  // M2M paroisses → evenements_rels (parent_id, path='paroisses', paroisses_id, order)
  const relsRows = parsed.data.paroisseIds.map((paroisseId, index) => ({
    parent_id: newId,
    path: 'paroisses',
    paroisses_id: paroisseId,
    order: index,
  }))
  const { error: relsErr } = await supabase.from('evenements_rels').insert(relsRows)
  if (relsErr) {
    // eslint-disable-next-line no-console
    console.error('[contrib/createEvenement] rels insert error', relsErr.message)
    // On ne rollback pas (Supabase JS ne supporte pas les txns multi-statements
    // depuis le client) — on log et on continue. L'événement existe avec 0
    // paroisses liées, l'admin pourra corriger.
  }

  await recordAuditLog({
    acteurId: user.id,
    action: dbStatut === 'published' ? 'evenement.publish_create' : 'evenement.create',
    cible: { type: 'evenement', id: newId },
    details: {
      statut: dbStatut,
      paroisseIds: parsed.data.paroisseIds,
      intent: parsed.data.intent,
      categorie: parsed.data.categorie,
    },
  })

  revalidateTag('evenements')

  redirect('/contenu/evenements')
}
