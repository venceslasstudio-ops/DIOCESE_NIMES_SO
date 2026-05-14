/**
 * Upload médias vers Payload avec optimisation sharp + mapping cache.
 *
 * Conventions :
 * - Génère variantes WebP + JPEG fallback en plusieurs tailles
 * - Stocke le mapping source → mediaId dans docs/seed-data/.cache/media-ids.json
 * - Alt text obligatoire (a11y)
 */
import { readFileSync } from 'fs'
import { resolve, basename } from 'path'
import type { BasePayload } from 'payload'
import sharp from 'sharp'
import { mkdir, writeFile, readFile } from 'fs/promises'

const CACHE_PATH = 'docs/seed-data/.cache/media-ids.json'
const VARIANT_WIDTHS = [1920, 1280, 640, 320]

interface MediaMeta {
  alt: string
  caption?: string
  category?: string
  paroisseSlug?: string
  droitsValides?: boolean
}

type MediaCache = Record<string, number | string>

async function loadCache(): Promise<MediaCache> {
  try {
    const raw = await readFile(CACHE_PATH, 'utf8')
    return JSON.parse(raw) as MediaCache
  } catch {
    return {}
  }
}

async function saveCache(cache: MediaCache): Promise<void> {
  await mkdir('docs/seed-data/.cache', { recursive: true })
  await writeFile(CACHE_PATH, JSON.stringify(cache, null, 2))
}

/**
 * Upload un fichier image source vers la collection `medias`.
 * Retourne l'ID du média créé.
 */
export async function uploadMedia(
  payload: BasePayload,
  sourcePath: string,
  meta: MediaMeta,
): Promise<number | string> {
  const cache = await loadCache()
  const key = resolve(sourcePath)

  if (cache[key]) {
    payload.logger.info(`[media] Cache hit : ${basename(key)} → id ${String(cache[key])}`)
    return cache[key]
  }

  const buffer = readFileSync(key)
  const image = sharp(buffer)
  const metadata = await image.metadata()
  const ext = metadata.format === 'png' ? 'png' : 'jpg'

  // Pour le seed, on upload le fichier source brut.
  // Sharp (via Payload upload config) génère automatiquement
  // les variantes thumbnail/card/feature/hero/og définies dans la collection Medias.
  // On ne génère pas manuellement 8 variantes car Payload le fait déjà.

  const paroisseId = meta.paroisseSlug
    ? await resolveParoisseIdForMedia(payload, meta.paroisseSlug)
    : undefined

  const doc = await payload.create({
    collection: 'medias',
    data: {
      alt: meta.alt,
      caption: meta.caption ?? '',
      category: (meta.category as never) ?? 'autre',
      paroisse: paroisseId,
      uploadedAt: new Date().toISOString(),
    },
    file: {
      name: basename(key),
      data: buffer,
      mimetype: ext === 'png' ? 'image/png' : 'image/jpeg',
      size: buffer.length,
    },
    overrideAccess: true,
  })

  const id = doc.id as number | string
  cache[key] = id
  await saveCache(cache)

  payload.logger.info(`[media] Uploaded ${basename(key)} → id ${String(id)}`)
  return id
}

async function resolveParoisseIdForMedia(
  payload: BasePayload,
  slug: string,
): Promise<number | undefined> {
  const res = await payload.find({
    collection: 'paroisses',
    where: { slug: { equals: slug } },
    limit: 1,
    overrideAccess: true,
  })
  return res.docs[0] ? res.docs[0].id : undefined
}
