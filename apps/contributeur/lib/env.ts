import { z } from 'zod'

/**
 * Validation Zod minimaliste des variables d'env nécessaires
 * à l'app `contributeur`.
 *
 * En phase de build (`NEXT_PHASE === 'phase-production-build'`) on dégrade
 * en warning et on retourne des placeholders pour éviter de bloquer la
 * collecte de pages statiques pendant `next build` sous Cloudflare Workers
 * (les secrets `SUPABASE_*` ne sont injectés qu'au runtime via wrangler vars).
 */
const PublicEnvSchema = z.object({
  NEXT_PUBLIC_SITE_URL: z.string().url().default('http://localhost:3002'),
  NEXT_PUBLIC_SUPABASE_URL: z.string().url(),
  NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: z.string().min(1),
  NEXT_PUBLIC_ENVIRONMENT: z.enum(['development', 'staging', 'production']).default('development'),
})

const ServerEnvSchema = PublicEnvSchema.extend({
  SUPABASE_SECRET_KEY: z.string().min(1).optional(),
})

export type PublicEnv = z.infer<typeof PublicEnvSchema>
export type ServerEnv = z.infer<typeof ServerEnvSchema>

const FALLBACK_DURING_BUILD: ServerEnv = {
  NEXT_PUBLIC_SITE_URL: 'http://localhost:3002',
  NEXT_PUBLIC_SUPABASE_URL: 'https://pwkguejpxaiilzdajlkk.supabase.co',
  NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: 'build-time-placeholder',
  NEXT_PUBLIC_ENVIRONMENT: 'staging',
}

let cached: ServerEnv | null = null

export function getEnv(): ServerEnv {
  if (cached) return cached

  const isBuild = process.env.NEXT_PHASE === 'phase-production-build'

  const candidates = {
    NEXT_PUBLIC_SITE_URL: process.env.NEXT_PUBLIC_SITE_URL,
    NEXT_PUBLIC_SUPABASE_URL: process.env.NEXT_PUBLIC_SUPABASE_URL ?? process.env.SUPABASE_URL,
    NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY:
      process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ??
      process.env.SUPABASE_PUBLISHABLE_KEY ??
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
    NEXT_PUBLIC_ENVIRONMENT: process.env.NEXT_PUBLIC_ENVIRONMENT,
    SUPABASE_SECRET_KEY: process.env.SUPABASE_SECRET_KEY ?? process.env.SUPABASE_SERVICE_ROLE_KEY,
  }

  const parsed = ServerEnvSchema.safeParse(candidates)
  if (parsed.success) {
    cached = parsed.data
    return cached
  }

  if (isBuild) {
    // eslint-disable-next-line no-console
    console.warn(
      '[contributeur/env] Validation Zod échouée pendant `next build` — fallback placeholders.',
      parsed.error.flatten().fieldErrors,
    )
    return FALLBACK_DURING_BUILD
  }

  throw new Error(
    `[contributeur/env] Configuration invalide: ${JSON.stringify(parsed.error.flatten().fieldErrors)}`,
  )
}

export function getPublicEnv(): PublicEnv {
  const env = getEnv()
  return {
    NEXT_PUBLIC_SITE_URL: env.NEXT_PUBLIC_SITE_URL,
    NEXT_PUBLIC_SUPABASE_URL: env.NEXT_PUBLIC_SUPABASE_URL,
    NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
    NEXT_PUBLIC_ENVIRONMENT: env.NEXT_PUBLIC_ENVIRONMENT,
  }
}
