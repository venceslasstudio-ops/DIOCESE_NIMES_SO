'use server'

import { revalidateTag } from 'next/cache'
import { redirect } from 'next/navigation'
import { z } from 'zod'

import { recordAuditLog } from '@/lib/audit/record'
import { getCurrentUser } from '@/lib/auth/get-current-user'
import { createServerClient } from '@/lib/supabase/server'
import type { LexicalRoot } from '@/lib/supabase/types'

import { initialCreateDecesState, type CreateDecesState } from './state'

function slugify(input: string): string {
  return input
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60)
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

const CreateDecesSchema = z.object({
  nomPrincipal: z.string().min(2, 'Le nom du défunt est requis.').max(100, 'Nom trop long.'),
  dateEvenement: z
    .string()
    .min(1, 'La date du décès est requise.')
    .refine((s) => !Number.isNaN(new Date(s).getTime()), 'Date invalide.'),
  paroisseId: z.coerce.number().int().positive('Sélectionnez une paroisse.'),
  description: z.string().max(20_000).optional().default(''),
  consentementPublication: z
    .union([z.literal('on'), z.literal(''), z.undefined()])
    .transform((v) => v === 'on'),
  consentementPhoto: z
    .union([z.literal('on'), z.literal(''), z.undefined()])
    .transform((v) => v === 'on'),
})

export async function createDecesAction(
  _prev: CreateDecesState,
  formData: FormData,
): Promise<CreateDecesState> {
  const raw = {
    nomPrincipal: String(formData.get('nomPrincipal') ?? '').trim(),
    dateEvenement: String(formData.get('dateEvenement') ?? ''),
    paroisseId: String(formData.get('paroisseId') ?? ''),
    description: String(formData.get('description') ?? ''),
    consentementPublication: formData.get('consentementPublication') as 'on' | undefined,
    consentementPhoto: formData.get('consentementPhoto') as 'on' | undefined,
  }

  const parsed = CreateDecesSchema.safeParse(raw)
  if (!parsed.success) {
    const fieldErrors: CreateDecesState['fieldErrors'] = {}
    for (const issue of parsed.error.issues) {
      const key = issue.path[0] as keyof CreateDecesState['fieldErrors']
      if (key && !fieldErrors[key]) fieldErrors[key] = issue.message
    }
    return {
      ok: false,
      error: null,
      fieldErrors,
      values: {
        ...initialCreateDecesState.values,
        nomPrincipal: raw.nomPrincipal,
        dateEvenement: raw.dateEvenement,
        paroisseId: raw.paroisseId,
        description: raw.description,
        consentementPublication: raw.consentementPublication === 'on',
        consentementPhoto: raw.consentementPhoto === 'on',
      },
    }
  }

  const user = await getCurrentUser()
  if (!user || !user.payloadId) {
    return {
      ok: false,
      error: 'Vous devez être connecté.',
      fieldErrors: {},
      values: initialCreateDecesState.values,
    }
  }

  const isAdmin = user.role === 'super' || user.role === 'pretre'
  const isContrib = user.role === 'contributeur'
  if (!isAdmin && !isContrib) {
    return {
      ok: false,
      error: 'Action non autorisée pour votre rôle.',
      fieldErrors: {},
      values: initialCreateDecesState.values,
    }
  }
  if (!isAdmin && !user.paroisseIds.includes(parsed.data.paroisseId)) {
    return {
      ok: false,
      error: null,
      fieldErrors: { paroisseId: 'Hors de votre périmètre de contribution.' },
      values: initialCreateDecesState.values,
    }
  }

  const supabase = await createServerClient()

  const slug = `deces-${slugify(parsed.data.nomPrincipal)}-${Date.now().toString(36)}`
  const description = plainTextToLexical(parsed.data.description)

  // statut : décès = workflow simplifié. Toujours `draft` au départ (validation
  // par prêtre requise pour publication). Cf. VieParoisse access control.
  const insertPayload: Record<string, unknown> = {
    type: 'deces',
    statut: 'draft',
    slug,
    nom_principal: parsed.data.nomPrincipal,
    date_evenement: new Date(parsed.data.dateEvenement).toISOString(),
    paroisse_id: parsed.data.paroisseId,
    description,
    consentement_publication: parsed.data.consentementPublication,
    consentement_photo: parsed.data.consentementPhoto,
  }

  const { data, error } = await supabase
    .from('vie_paroisse')
    .insert(insertPayload)
    .select('id')
    .single()

  if (error || !data) {
    // eslint-disable-next-line no-console
    console.error('[contrib/createDeces] insert error', error?.message)
    return {
      ok: false,
      error: "Impossible d'enregistrer l'annonce de décès.",
      fieldErrors: {},
      values: initialCreateDecesState.values,
    }
  }

  const newId = (data as { id: number }).id

  await recordAuditLog({
    acteurId: user.id,
    action: 'vie-paroisse.create',
    cible: { type: 'vie-paroisse', id: newId },
    details: {
      type: 'deces',
      paroisseId: parsed.data.paroisseId,
      consentementPublication: parsed.data.consentementPublication,
    },
  })

  revalidateTag('vie-paroisse')

  redirect('/vie-paroissiale/deces')
}
