'use server'

import { revalidateTag } from 'next/cache'
import { redirect } from 'next/navigation'
import { z } from 'zod'

import { recordAuditLog } from '@/lib/audit/record'
import { getCurrentUser } from '@/lib/auth/get-current-user'
import { createServerClient } from '@/lib/supabase/server'
import type { LexicalRoot } from '@/lib/supabase/types'

import { initialCreateAnnonceState, type CreateAnnonceState } from './state'

/** Slug FR : ASCII basse + dash + tronqué 80c. */
function slugify(input: string): string {
  return input
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80)
}

/**
 * Construit un document Lexical minimal à partir d'un texte brut multi-lignes.
 * Évite toute injection HTML : on n'accepte que du texte ; chaque ligne devient
 * un paragraphe. Aucune feature inline (bold/italic) à ce stade — l'éditeur
 * riche complet est livré en Phase 3b-4.
 */
function plainTextToLexical(raw: string): LexicalRoot {
  const lines = raw.split(/\r?\n/).map((l) => l.trim())
  const paragraphs = lines.filter((l) => l.length > 0)
  if (paragraphs.length === 0) {
    return { root: { type: 'root', children: [] } }
  }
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

const CategorieSchema = z.enum(['annonce', 'evenement', 'besoin', 'offre', 'urgence'])

const CreateAnnonceSchema = z.object({
  titre: z
    .string()
    .min(3, 'Le titre doit faire au moins 3 caractères.')
    .max(120, 'Le titre ne peut pas dépasser 120 caractères.'),
  contenu: z
    .string()
    .min(1, 'Le contenu ne peut pas être vide.')
    .max(20_000, 'Contenu trop long (>20 000 caractères).'),
  paroisseId: z.coerce
    .number({ message: 'Paroisse invalide.' })
    .int()
    .positive('Sélectionnez une paroisse.'),
  categorie: CategorieSchema,
  intent: z.enum(['draft', 'publish']).default('draft'),
})

export async function createAnnonceAction(
  _prev: CreateAnnonceState,
  formData: FormData,
): Promise<CreateAnnonceState> {
  const raw = {
    titre: String(formData.get('titre') ?? '').trim(),
    contenu: String(formData.get('contenu') ?? ''),
    paroisseId: String(formData.get('paroisseId') ?? ''),
    categorie: String(formData.get('categorie') ?? 'annonce'),
    intent: String(formData.get('intent') ?? 'draft'),
  }

  const parsed = CreateAnnonceSchema.safeParse(raw)
  if (!parsed.success) {
    const fieldErrors: CreateAnnonceState['fieldErrors'] = {}
    for (const issue of parsed.error.issues) {
      const key = issue.path[0] as keyof CreateAnnonceState['fieldErrors']
      if (key && !fieldErrors[key]) fieldErrors[key] = issue.message
    }
    return {
      ok: false,
      error: null,
      fieldErrors,
      values: { ...initialCreateAnnonceState.values, ...raw } as CreateAnnonceState['values'],
    }
  }

  const user = await getCurrentUser()
  if (!user || !user.payloadId) {
    return {
      ok: false,
      error: 'Vous devez être connecté pour publier une annonce.',
      fieldErrors: {},
      values: parsed.data as unknown as CreateAnnonceState['values'],
    }
  }

  // Contributeur : la paroisse choisie doit faire partie de ses paroisses autorisées.
  const isAdmin = user.role === 'super' || user.role === 'pretre'
  if (!isAdmin) {
    if (!user.paroisseIds.includes(parsed.data.paroisseId)) {
      return {
        ok: false,
        error: null,
        fieldErrors: { paroisseId: 'Vous ne contribuez pas à cette paroisse.' },
        values: parsed.data as unknown as CreateAnnonceState['values'],
      }
    }
  }

  // Workflow statut :
  //   contributeur + publish → review (modération)
  //   contributeur + draft  → draft
  //   pretre/super + publish → published
  //   pretre/super + draft  → draft
  const wantsPublish = parsed.data.intent === 'publish'
  const dbStatut: 'draft' | 'review' | 'published' = !wantsPublish
    ? 'draft'
    : isAdmin
      ? 'published'
      : 'review'

  const supabase = await createServerClient()

  const slugBase = slugify(parsed.data.titre)
  const slug = slugBase.length > 0 ? `${slugBase}-${Date.now().toString(36)}` : null

  const contenu = plainTextToLexical(parsed.data.contenu)

  const nowIso = new Date().toISOString()

  // Insert. Les hooks Payload (assignAuteur, autoExtrait, sanitizeTitre, etc.)
  // ne s'exécutent PAS quand on écrit en SQL direct via Supabase — on assume
  // donc explicitement : titre déjà trim, slug calculé, auteur_id assigné ici,
  // extrait calculé à la volée (~140c).
  const extrait = parsed.data.contenu.replace(/\s+/g, ' ').trim().slice(0, 280)

  const insertPayload: Record<string, unknown> = {
    titre: parsed.data.titre,
    slug,
    contenu,
    extrait,
    paroisse_id: parsed.data.paroisseId,
    categorie: parsed.data.categorie,
    statut: dbStatut,
    _status: dbStatut === 'published' ? 'published' : 'draft',
    auteur_id: user.payloadId,
    published_at: dbStatut === 'published' ? nowIso : null,
  }

  const { data, error } = await supabase
    .from('annonces')
    .insert(insertPayload)
    .select('id')
    .single()

  if (error || !data) {
    // eslint-disable-next-line no-console
    console.error('[contrib/createAnnonce] supabase insert error', error?.message)
    return {
      ok: false,
      error: "Impossible d'enregistrer l'annonce pour le moment. Réessayez dans un instant.",
      fieldErrors: {},
      values: parsed.data as unknown as CreateAnnonceState['values'],
    }
  }

  const newId = (data as { id: number }).id

  await recordAuditLog({
    acteurId: user.id,
    action: dbStatut === 'published' ? 'annonce.publish_create' : 'annonce.create',
    cible: { type: 'annonce', id: newId },
    details: { statut: dbStatut, paroisseId: parsed.data.paroisseId, intent: parsed.data.intent },
  })

  // Invalide les caches reads
  revalidateTag('annonces')
  revalidateTag(`annonce:${String(newId)}`)

  redirect(`/contenu/annonces/${String(newId)}`)
}
