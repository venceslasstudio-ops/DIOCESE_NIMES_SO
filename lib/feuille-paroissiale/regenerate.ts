import type { Payload } from 'payload'
import { logger } from '@/lib/logger'
import { uploadToSupabaseStorage } from '@/lib/storage/supabase'
import { purgeCloudflareCache } from '@/lib/cdn/purge-cloudflare'
import { getEnv } from '@/lib/env'
import { generateFeuillePdf, PAROISSE_SLUGS } from './generate-pdf'
import { getWeekIsoLabel } from './week'

export interface RegenerateOptions {
  paroisseSlug: string
  weekStart: Date
  triggerSource:
    | 'manual'
    | 'annonce'
    | 'evenement'
    | 'horaire'
    | 'intention'
    | 'vie-paroisse'
    | 'cron-fallback'
  triggerDocId?: string
  payload: Payload
  force?: boolean
  /** User ID for audit trail when triggerSource === 'manual'. Defaults to 'manual' if not provided. */
  actor?: string
}

export interface RegenerateResult {
  skipped: boolean
  version: number
  storageKey: string
  contentHash: string
  byteSize: number
  durationMs: number
}

export class InvalidParoisseError extends Error {
  constructor(message: string) {
    super(message)
    this.name = 'InvalidParoisseError'
  }
}

/* ─── Lock applicatif en mémoire (par slug+week+force) ─────────────── */

const locks = new Map<string, Promise<RegenerateResult | null>>()

function lockKey(slug: string, weekIso: string, force: boolean): string {
  return `${slug}:${weekIso}:${force ? 'force' : 'normal'}`
}

/**
 * Sérialise les régénérations concurrentes pour un même (slug, week, force).
 * Si une régénération est déjà en cours, les appelants suivants attendent
 * le résultat de la première (shared promise) au lieu de relancer un travail
 * parallèle. Cela garantit qu'une rafale de N hooks produit au plus 1 upload.
 */
async function withLock<T>(
  slug: string,
  weekIso: string,
  force: boolean,
  fn: () => Promise<T>,
): Promise<T> {
  const key = lockKey(slug, weekIso, force)
  const existing = locks.get(key)
  if (existing) {
    logger.info({ paroisseSlug: slug, weekIso, force }, 'feuille.regenerate.lock_wait')
    return existing as Promise<T>
  }
  const promise = fn().finally(() => {
    locks.delete(key)
  })
  locks.set(key, promise as Promise<RegenerateResult | null>)
  return promise
}

/* ─── Audit trail helper ───────────────────────────────────────────── */

async function writeAuditLog(
  payload: Payload,
  opts: {
    actor: string
    target: string
    triggerSource: string
    triggerDocId?: string
    version: number
    byteSize: number
    contentHash: string
  },
): Promise<void> {
  try {
    await payload.create({
      collection: 'audit-logs',
      data: {
        userId: opts.actor,
        action: 'feuille.regenerated',
        targetType: 'feuille',
        targetId: opts.target,
        payloadDiff: {
          triggerSource: opts.triggerSource,
          triggerDocId: opts.triggerDocId,
          version: opts.version,
          byteSize: opts.byteSize,
          contentHash: opts.contentHash,
        },
      },
      overrideAccess: true,
    })
  } catch (err: unknown) {
    logger.error({ target: opts.target, err }, 'feuille.audit.error')
  }
}

/* ─── Service principal ────────────────────────────────────────────── */

export async function regenerateFeuille(opts: RegenerateOptions): Promise<RegenerateResult> {
  const {
    paroisseSlug,
    weekStart,
    triggerSource,
    triggerDocId,
    payload,
    force = false,
    actor,
  } = opts
  const weekIsoLabel = getWeekIsoLabel(weekStart)
  const storageKey = `feuilles/${paroisseSlug}/${weekIsoLabel}.pdf`

  logger.info(
    {
      paroisseSlug,
      weekStart: weekStart.toISOString(),
      weekIsoLabel,
      triggerSource,
      triggerDocId,
      force,
    },
    'feuille.regeneration.start',
  )

  return withLock(paroisseSlug, weekIsoLabel, force, async () => {
    const startTime = performance.now()

    // 1. Générer le PDF
    if (!PAROISSE_SLUGS.includes(paroisseSlug as (typeof PAROISSE_SLUGS)[number])) {
      throw new InvalidParoisseError(`Slug de paroisse invalide: ${paroisseSlug}`)
    }
    let generateResult
    try {
      generateResult = await generateFeuillePdf({
        paroisseSlug: paroisseSlug as (typeof PAROISSE_SLUGS)[number],
        weekStart,
        payload,
      })
    } catch (err) {
      logger.error(
        { paroisseSlug, weekStart: weekStart.toISOString(), err },
        'feuille.regenerate.generate_error',
      )
      throw err
    }

    const { buffer, contentHash, byteSize } = generateResult
    const generationMs = Math.round(performance.now() - startTime)

    // 2. Lire l'enregistrement existant
    let existing:
      | ({
          id: string | number
          version: number
          contentHash: string
        } & Record<string, unknown>)
      | null = null

    try {
      const docs = await payload.find({
        collection: 'feuilles-paroissiales',
        where: {
          and: [
            { 'paroisseId.slug': { equals: paroisseSlug } },
            { weekIsoLabel: { equals: weekIsoLabel } },
          ],
        },
        limit: 1,
        depth: 0,
        overrideAccess: true,
      })
      if (docs.docs.length > 0) {
        existing = docs.docs[0] as unknown as {
          id: string | number
          version: number
          contentHash: string
        } & Record<string, unknown>
      }
    } catch (err) {
      logger.error({ paroisseSlug, weekIsoLabel, err }, 'feuille.regenerate.find_error')
    }

    // 3. Déduplication par contentHash
    if (!force && existing?.contentHash === contentHash) {
      logger.info({ paroisseSlug, weekIsoLabel, contentHash }, 'feuille.regenerate.skipped')
      return {
        skipped: true,
        version: existing.version,
        storageKey,
        contentHash,
        byteSize,
        durationMs: generationMs,
      }
    }

    // 4. Upload Supabase Storage
    let uploadOk = false
    try {
      const uploadRes = await uploadToSupabaseStorage(storageKey, buffer, 'application/pdf', {
        cacheControl: 'public, max-age=300, s-maxage=600',
        contentDisposition: `inline; filename="feuille-paroissiale-${paroisseSlug}-${weekIsoLabel}.pdf"`,
      })
      uploadOk = uploadRes.ok
      if (!uploadOk) {
        throw new Error(uploadRes.error ?? 'Upload failed')
      }
    } catch (err) {
      logger.error(
        { paroisseSlug, weekIsoLabel, storageKey, err },
        'feuille.regenerate.upload_error',
      )
      // Retry une fois après 5s
      await new Promise((r) => setTimeout(r, 5000))
      try {
        const retryRes = await uploadToSupabaseStorage(storageKey, buffer, 'application/pdf', {
          cacheControl: 'public, max-age=300, s-maxage=600',
          contentDisposition: `inline; filename="feuille-paroissiale-${paroisseSlug}-${weekIsoLabel}.pdf"`,
        })
        uploadOk = retryRes.ok
        if (!uploadOk) {
          throw new Error(retryRes.error ?? 'Upload retry failed')
        }
      } catch (retryErr) {
        logger.error(
          { paroisseSlug, weekIsoLabel, storageKey, retryErr },
          'feuille.regenerate.upload_retry_failed',
        )
        throw retryErr
      }
    }

    // 5. Upsert dans la collection
    const version = existing ? existing.version + 1 : 1
    const paroisseDoc = await payload.find({
      collection: 'paroisses',
      where: { slug: { equals: paroisseSlug } },
      limit: 1,
      depth: 0,
      overrideAccess: true,
    })
    const paroisseId = paroisseDoc.docs[0]?.id
    if (!paroisseId) {
      throw new InvalidParoisseError(`Paroisse introuvable: ${paroisseSlug}`)
    }

    const baseData = {
      paroisseId,
      weekStart: weekStart.toISOString().split('T')[0] ?? '',
      weekIsoLabel,
      storageKey,
      contentHash,
      byteSize,
      generatedAt: new Date().toISOString(),
      generationDurationMs: generationMs,
      sections: generateResult.sections,
      triggerSource,
      triggerDocId: triggerDocId ?? null,
      version,
    }

    try {
      if (existing) {
        await payload.update({
          collection: 'feuilles-paroissiales',
          id: existing.id,
          data: baseData,
          overrideAccess: true,
          draft: false,
        })
      } else {
        await payload.create({
          collection: 'feuilles-paroissiales',
          data: baseData,
          overrideAccess: true,
          draft: false,
        })
      }
    } catch (err) {
      logger.error({ paroisseSlug, weekIsoLabel, err }, 'feuille.regenerate.upsert_error')
      throw err
    }

    const durationMs = Math.round(performance.now() - startTime)
    logger.info(
      {
        paroisseSlug,
        weekIsoLabel,
        version,
        byteSize,
        durationMs,
        contentHash,
      },
      'feuille.regenerate.success',
    )

    // 6. Audit trail
    const auditActor = triggerSource === 'manual' ? (actor ?? 'manual') : 'system'
    await writeAuditLog(payload, {
      actor: auditActor,
      target: storageKey,
      triggerSource,
      triggerDocId,
      version,
      byteSize,
      contentHash,
    })

    // 7. Purge CDN (asynchrone, non-bloquant — story 8.3)
    const siteUrl = getEnv().NEXT_PUBLIC_SITE_URL.replace(/\/$/, '')
    void purgeCloudflareCache({
      urls: [
        `${siteUrl}/api/feuille/${paroisseSlug}?week=${weekIsoLabel}`,
        `${siteUrl}/api/feuille/${paroisseSlug}`,
      ],
    }).catch((err: unknown) => {
      logger.warn({ paroisseSlug, weekIsoLabel, err }, 'feuille.regenerate.purge_failed')
    })

    return {
      skipped: false,
      version,
      storageKey,
      contentHash,
      byteSize,
      durationMs,
    }
  })
}
