import { z } from 'zod'

export const profileUpdateSchema = z.object({
  nom: z.string().trim().min(2, 'Nom trop court').max(80, 'Nom trop long').optional(),
  bio: z.string().trim().max(500).nullable().optional(),
  bioPublique: z.string().trim().max(2000).nullable().optional(),
  jobTitle: z.string().trim().max(80).nullable().optional(),
  publicProfile: z.boolean().optional(),
  paroisse: z.union([z.number().int().positive(), z.null()]).optional(),
  photoSaintSlug: z.union([z.string().regex(/^[a-z0-9-]{2,64}$/), z.null()]).optional(),
  photoUrl: z.union([z.string().max(500), z.null()]).optional(),
  champsCustom: z.record(z.string().min(1).max(40), z.string().max(200)).nullable().optional(),
})

export type ProfileUpdateInput = z.infer<typeof profileUpdateSchema>

export interface ProfileMe {
  id: number
  supabaseUid: string
  email: string
  nom: string
  photoUrl: string | null
  photoSaintSlug: string | null
  paroisse: { id: number; slug: string; nom: string; couleur: string } | null
  bio: string | null
  bioPublique: string | null
  jobTitle: string | null
  publicProfile: boolean
  champsCustom: Record<string, string> | null
  role:
    | 'super-admin'
    | 'pretre'
    | 'contributeur'
    | 'moderateur'
    | 'utilisateur-verifie'
    | 'utilisateur'
  verifie: boolean
  paroissesContrib: { id: number; slug: string; nom: string }[]
  acceptedCguVersion: string | null
  createdAt: string
}
