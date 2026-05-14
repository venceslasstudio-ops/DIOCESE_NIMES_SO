/**
 * Chargement typé de fichiers YAML avec validation Zod.
 */
import { readFileSync } from 'fs'
// eslint-disable-next-line @typescript-eslint/ban-ts-comment
// @ts-ignore — js-yaml installé en devDeps, types dispo après pnpm install
import { load } from 'js-yaml'
import type { z } from 'zod'

export function loadYaml<T>(path: string, schema?: z.ZodType<T>): T {
  const raw = readFileSync(path, 'utf8')
  const parsed = load(raw) as unknown

  if (schema) {
    const result = schema.safeParse(parsed)
    if (!result.success) {
      throw new Error(`Validation YAML échouée pour ${path}:\n${result.error.message}`)
    }
    return result.data
  }

  return parsed as T
}
