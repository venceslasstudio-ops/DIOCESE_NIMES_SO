import { createAdminClient } from '@/lib/supabase/server'

export interface StorageObjectInfo {
  name: string
  bucket: string
  size: number
  updatedAt: string
}

/**
 * Liste récursivement tous les objets d'un bucket Supabase Storage.
 * Gère la pagination automatique (max 1000 par appel).
 */
export async function listStorageObjects(
  bucket: string,
  prefix = '',
): Promise<StorageObjectInfo[]> {
  const supabase = createAdminClient()
  const results: StorageObjectInfo[] = []
  let offset = 0
  const limit = 1000
  let hasMore = true

  while (hasMore) {
    const { data, error } = await supabase.storage.from(bucket).list(prefix, {
      limit,
      offset,
    })

    if (error) {
      throw new Error(`Storage list failed for bucket "${bucket}": ${error.message}`)
    }

    for (const item of data) {
      const itemName = item.name
      if (item.id) {
        // C'est un fichier (les "folders" n'ont pas d'id)
        results.push({
          name: prefix ? `${prefix}/${itemName}` : itemName,
          bucket,
          size: typeof item.metadata?.size === 'number' ? item.metadata.size : 0,
          updatedAt: item.updated_at ?? '',
        })
      } else {
        // C'est un dossier — récursion
        const folderPrefix = prefix ? `${prefix}/${itemName}` : itemName
        const nested = await listStorageObjects(bucket, folderPrefix)
        results.push(...nested)
      }
    }

    if (data.length < limit) {
      hasMore = false
    } else {
      offset += limit
    }
  }

  return results
}

/**
 * Télécharge un objet Supabase Storage et retourne son contenu binaire.
 */
export async function downloadStorageObject(bucket: string, path: string): Promise<Uint8Array> {
  const supabase = createAdminClient()
  const { data, error } = await supabase.storage.from(bucket).download(path)

  if (error) {
    throw new Error(`Storage download failed for "${bucket}/${path}": ${error.message}`)
  }

  return new Uint8Array(await data.arrayBuffer())
}

/**
 * Crée une archive TAR en mémoire à partir d'une liste d'objets Storage.
 * Utilise tar-stream (Node.js runtime requis).
 *
 * ⚠️ En Workers Cloudflare, préférer un stream avec TransformStream
 * pour ne pas charger l'archive entière en mémoire.
 */
export async function createTarArchive(
  objects: { path: string; data: Uint8Array }[],
): Promise<Buffer> {
  const { pack } = await import('tar-stream')
  const archive = pack()
  const chunks: Buffer[] = []

  archive.on('data', (chunk: Buffer) => chunks.push(chunk))

  for (const obj of objects) {
    archive.entry({ name: obj.path, size: obj.data.length }, Buffer.from(obj.data))
  }

  archive.finalize()

  // Attendre la fin du stream
  await new Promise<void>((resolve, reject) => {
    archive.on('end', resolve)
    archive.on('error', reject)
  })

  return Buffer.concat(chunks)
}
