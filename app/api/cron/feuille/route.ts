export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

import type { NextRequest } from 'next/server'
import { NextResponse } from 'next/server'
import { getPayload } from 'payload'
import config from '@payload-config'

import { logger } from '@/lib/logger'
import { verifyCronToken } from '@/lib/push/cron-auth'
import { regenerateFeuille } from '@/lib/feuille-paroissiale/regenerate'
import { getWeekStartFromDate } from '@/lib/feuille-paroissiale/enqueue-regeneration'

const PAROISSE_SLUGS = [
  'bethleem',
  'notre-dame-des-enfants',
  'caissargues',
  'saint-pierre',
  'saint-cesaire',
] as const

/**
 * Cron fallback pour la régénération des feuilles paroissiales.
 *
 * Deux schedules dans wrangler.toml :
 *   - "0 6 * * 1" → lundi 6h00 : régénère la semaine courante (nouvelle semaine)
 *   - "0 3 * * *" → tous les jours 3h00 : vérifie si la feuille courante est > 24h
 */
export async function POST(req: NextRequest) {
  const authHeader = req.headers.get('authorization')
  if (!verifyCronToken(authHeader)) {
    return NextResponse.json({ error: 'Non autorisé' }, { status: 401 })
  }

  const now = new Date()
  const parisHour = new Date(now.toLocaleString('en-US', { timeZone: 'Europe/Paris' })).getHours()
  const parisDay = new Date(now.toLocaleString('en-US', { timeZone: 'Europe/Paris' })).getDay()

  const isMonday6h = parisDay === 1 && parisHour === 6
  const isDaily3h = parisHour === 3

  logger.info({ isMonday6h, isDaily3h, parisHour, parisDay }, 'feuille.cron.start')

  const payload = await getPayload({ config })
  const currentWeek = getWeekStartFromDate(now)

  const results: {
    paroisseSlug: string
    ok: boolean
    skipped?: boolean
    version?: number
    error?: string
  }[] = []

  for (const paroisseSlug of PAROISSE_SLUGS) {
    try {
      let weekStart = currentWeek

      if (isMonday6h) {
        // Lundi 6h → on régénère la semaine en cours (la "nouvelle" semaine)
        weekStart = currentWeek
      } else if (isDaily3h) {
        // Tous les jours 3h → on vérifie si l'enregistrement courant a > 24h
        const docs = await payload.find({
          collection: 'feuilles-paroissiales' as 'paroisses',
          where: {
            and: [
              { 'paroisseId.slug': { equals: paroisseSlug } },
              { weekIsoLabel: { equals: getWeekIsoLabel(currentWeek) } },
            ],
          },
          limit: 1,
          depth: 0,
          overrideAccess: true,
        })
        const existing = docs.docs[0] as unknown as { generatedAt?: string } | undefined
        if (existing?.generatedAt) {
          const generatedAt = new Date(existing.generatedAt)
          const ageHours = (now.getTime() - generatedAt.getTime()) / (1000 * 60 * 60)
          if (ageHours <= 24) {
            results.push({ paroisseSlug, ok: true, skipped: true })
            continue
          }
        }
      }

      const result = await regenerateFeuille({
        paroisseSlug,
        weekStart,
        triggerSource: 'cron-fallback',
        payload,
        force: false,
      })

      results.push({
        paroisseSlug,
        ok: true,
        skipped: result.skipped,
        version: result.version,
      })
    } catch (err) {
      const error = err instanceof Error ? err.message : String(err)
      logger.error({ paroisseSlug, err }, 'feuille.cron.error')
      results.push({ paroisseSlug, ok: false, error })
    }
  }

  const allOk = results.every((r) => r.ok)
  return NextResponse.json({ ok: allOk, results }, { status: allOk ? 200 : 207 })
}

// Helper local pour le label ISO (évite import circulaire avec week.ts si besoin)
function getWeekIsoLabel(date: Date): string {
  const d = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()))
  d.setUTCDate(d.getUTCDate() + 4 - (d.getUTCDay() || 7))
  const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1))
  const weekNo = Math.ceil(((+d - +yearStart) / 86400000 + 1) / 7)
  return `${d.getUTCFullYear().toString()}-W${weekNo.toString().padStart(2, '0')}`
}
