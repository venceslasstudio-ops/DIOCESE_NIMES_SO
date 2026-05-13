import { z } from 'zod'

export const DONATION_ICONS = ['heart', 'wallet', 'mission', 'sos', 'church', 'will'] as const

export const DONATION_SLUGS = [
  'denier',
  'quete-en-ligne',
  'mission-paroissiale',
  'urgence-caritative',
  'soutien-pretre',
  'legs-donation',
] as const

export const URL_WHITELIST = [
  'donnons-gard-catholique.fr',
  'nimes-catholique.fr',
  'catholique.fr',
] as const

const safeUrlSchema = z
  .url()
  .startsWith('https://', { message: 'Les URLs externes doivent utiliser HTTPS' })
  .refine(
    (val) => {
      try {
        const url = new URL(val)
        const hostname = url.hostname.toLowerCase()
        return URL_WHITELIST.some((d) => hostname === d || hostname.endsWith(`.${d}`))
      } catch {
        return false
      }
    },
    { message: `Domaine non autorisé. Whitelist : ${URL_WHITELIST.join(', ')}` },
  )
  .refine(
    (val) => {
      try {
        const url = new URL(val)
        const suspicious = ['javascript:', 'data:', 'vbscript:', '<script']
        return !suspicious.some((s) => url.href.toLowerCase().includes(s))
      } catch {
        return false
      }
    },
    { message: 'URL suspecte détectée' },
  )

const redirectionSchema = z.object({
  label: z.string().min(1),
  url: safeUrlSchema,
  openInNewTab: z.boolean(),
  rel: z.string().optional(),
})

const deductionFiscaleSchema = z.object({
  eligible: z.boolean(),
  pourcentage: z.number().min(0).max(100),
  texte: z.string().min(1),
})

export const donationChannelSchema = z.object({
  slug: z.enum(DONATION_SLUGS),
  titre: z.string().min(1),
  sousTitre: z.string().min(1),
  icone: z.enum(DONATION_ICONS),
  resume: z.string().min(10),
  montantSuggere: z.string().optional(),
  redirection: redirectionSchema,
  deductionFiscale: deductionFiscaleSchema,
  transparence: z.string().min(1),
  contact: z.string().optional(),
  paroisseSpecifique: z.boolean().optional(),
})

export const donationsCatalogSchema = z.array(donationChannelSchema)

export type DonationChannel = z.infer<typeof donationChannelSchema>
export type DonationIcon = (typeof DONATION_ICONS)[number]
export type DonationSlug = (typeof DONATION_SLUGS)[number]

export function validateCatalog(data: unknown): {
  success: boolean
  errors?: z.ZodError
} {
  const result = donationsCatalogSchema.safeParse(data)
  if (result.success) return { success: true }
  return { success: false, errors: result.error }
}
