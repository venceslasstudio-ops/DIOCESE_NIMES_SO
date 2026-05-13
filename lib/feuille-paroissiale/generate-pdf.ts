import { renderToBuffer } from '@react-pdf/renderer'
import { z } from 'zod'
import { createHash } from 'crypto'
import type { Payload } from 'payload'
import { logger } from '@/lib/logger'
import { getEnv } from '@/lib/env'
import { registerFonts } from './fonts'
import { FeuilleParoissialeDocument, type FeuilleDocumentData } from './document'
import { generateFeuilleQrDataUrl } from './qr'
import {
  loadParoisse,
  loadHorairesForWeek,
  loadDevotions,
  loadAnnoncesForWeek,
  loadEvenementsForWeek,
  loadVieParoisseForWeek,
  loadTopIntentionsPriere,
  loadLecturesDimanche,
  loadLiturgicalInfo,
  type LectureRef,
  type VieParoisseFeuille,
  type IntentionFeuille,
} from './data-loaders'

/* ─── Validation Zod ────────────────────────────────────────────── */

export const PAROISSE_SLUGS = [
  'bethleem',
  'notre-dame-des-enfants',
  'caissargues',
  'saint-pierre',
  'saint-cesaire',
] as const

export class InvalidWeekStartError extends Error {
  constructor(message = 'weekStart doit être un lundi 00:00 Europe/Paris') {
    super(message)
    this.name = 'InvalidWeekStartError'
  }
}

export const GenerateFeuilleInputSchema = z.object({
  paroisseSlug: z.enum(PAROISSE_SLUGS),
  weekStart: z.date().refine(
    (d) => {
      const fmt = new Intl.DateTimeFormat('fr-FR', {
        weekday: 'long',
        timeZone: 'Europe/Paris',
      })
      return fmt.format(d).toLowerCase().startsWith('lundi')
    },
    { message: 'weekStart doit être un lundi' },
  ),
  payload: z.any(), // Instance Payload — validée au runtime
  options: z
    .object({
      includeVieParoisse: z.boolean().optional().default(true),
      includeIntentionsPriere: z.boolean().optional().default(true),
      maxAnnonces: z.number().int().min(1).max(50).optional().default(10),
      maxEvenements: z.number().int().min(1).max(50).optional().default(12),
      locale: z.literal('fr').optional().default('fr'),
    })
    .optional()
    .default({
      includeVieParoisse: true,
      includeIntentionsPriere: true,
      maxAnnonces: 10,
      maxEvenements: 12,
      locale: 'fr',
    }),
})

export type GenerateFeuilleInput = z.input<typeof GenerateFeuilleInputSchema>

export interface GenerateFeuilleOutput {
  buffer: Buffer
  contentHash: string
  byteSize: number
  generatedAt: Date
  weekStart: Date
  weekEnd: Date
  paroisseSlug: string
  sections: {
    horaires: number
    annonces: number
    evenements: number
    intentions: number
    vieParoisse: number
    lecturesDimanche: boolean
  }
}

/* ─── Génération ────────────────────────────────────────────────── */

function getWeekEnd(weekStart: Date): Date {
  const end = new Date(weekStart)
  end.setDate(end.getDate() + 6)
  end.setHours(23, 59, 59, 999)
  return end
}

export async function generateFeuillePdf(
  rawInput: GenerateFeuilleInput,
): Promise<GenerateFeuilleOutput> {
  let input: z.infer<typeof GenerateFeuilleInputSchema>
  try {
    input = GenerateFeuilleInputSchema.parse(rawInput)
  } catch (err) {
    if (err instanceof z.ZodError) {
      const weekStartIssue = err.issues.find((i) => i.path[0] === 'weekStart')
      if (weekStartIssue) {
        throw new InvalidWeekStartError(weekStartIssue.message)
      }
    }
    throw err
  }
  const { paroisseSlug, weekStart, payload, options } = input
  const weekEnd = getWeekEnd(weekStart)
  const generatedAt = rawInput.weekStart

  logger.info({ paroisseSlug, weekStart: weekStart.toISOString() }, 'feuille.generate.start')
  const startTime = performance.now()

  try {
    registerFonts()

    // Charger la paroisse
    const paroisse = await loadParoisse(payload as Payload, paroisseSlug)
    if (!paroisse) {
      throw new InvalidWeekStartError(`Paroisse introuvable: ${paroisseSlug}`)
    }
    const paroisseId: number = paroisse.id

    // Charger les données en parallèle
    const [
      horaires,
      devotions,
      annonces,
      evenements,
      vieParoisse,
      intentions,
      lecturesData,
      liturgicalInfo,
    ] = await Promise.all([
      Promise.resolve(loadHorairesForWeek(paroisse, weekStart)),
      Promise.resolve(loadDevotions(paroisse)),
      loadAnnoncesForWeek(payload as Payload, paroisseId, weekStart, weekEnd, options.maxAnnonces),
      loadEvenementsForWeek(
        payload as Payload,
        paroisseId,
        weekStart,
        weekEnd,
        options.maxEvenements,
      ),
      options.includeVieParoisse
        ? loadVieParoisseForWeek(payload as Payload, paroisseId, weekStart, weekEnd)
        : Promise.resolve([] as VieParoisseFeuille[]),
      options.includeIntentionsPriere
        ? loadTopIntentionsPriere(payload as Payload, 5)
        : Promise.resolve([] as IntentionFeuille[]),
      loadLecturesDimanche(payload as Payload, weekStart),
      Promise.resolve(loadLiturgicalInfo(weekStart)),
    ])

    // Préparer les lectures
    const lectures: LectureRef[] = lecturesData?.references ?? []
    const evangileExtrait = lecturesData?.evangileExtrait ?? undefined

    const env = getEnv()
    const siteUrl = env.NEXT_PUBLIC_SITE_URL
    const canonicalParoisseUrl = `${siteUrl}/paroisses/${paroisseSlug}`
    const qrDataUrl = await generateFeuilleQrDataUrl(canonicalParoisseUrl)
    const logoDioceseUrl = env.DIOCESE_LOGO_URL ?? null

    // Données pour le document
    const docData: FeuilleDocumentData = {
      paroisse,
      paroisseSlug,
      weekStart: weekStart.toISOString(),
      weekEnd: weekEnd.toISOString(),
      generatedAt: generatedAt.toISOString(),
      liturgicalInfo,
      horaires,
      confessions: devotions.confession,
      adoration: devotions.adoration,
      chapelet: devotions.chapelet,
      lectures,
      evangileExtrait,
      annonces,
      maxAnnonces: options.maxAnnonces,
      evenements,
      vieParoisse,
      intentions,
      logoParoisseUrl: paroisse.photoCouvUrl,
      logoDioceseUrl,
      qrDataUrl,
      siteUrl,
    }

    const element = FeuilleParoissialeDocument(docData)
    const buffer = await renderToBuffer(element)

    const contentHash = createHash('sha256').update(buffer).digest('hex')
    const byteSize = buffer.byteLength
    const durationMs = Math.round(performance.now() - startTime)

    const sections = {
      horaires: horaires.length,
      annonces: annonces.length,
      evenements: evenements.length,
      intentions: intentions.length,
      vieParoisse: vieParoisse.length,
      lecturesDimanche: lectures.length > 0,
    }

    logger.info(
      { paroisseSlug, weekStart: weekStart.toISOString(), byteSize, durationMs, sections },
      'feuille.generate.success',
    )

    return {
      buffer,
      contentHash,
      byteSize,
      generatedAt,
      weekStart,
      weekEnd,
      paroisseSlug,
      sections,
    }
  } catch (error) {
    logger.error(
      { paroisseSlug, weekStart: weekStart.toISOString(), error, stack: (error as Error).stack },
      'feuille.generate.error',
    )
    throw error
  }
}
