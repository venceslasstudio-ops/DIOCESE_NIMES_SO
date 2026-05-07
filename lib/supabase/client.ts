'use client'

import { createBrowserClient as createSSRBrowserClient } from '@supabase/ssr'

import type { Database } from './database.types'

/**
 * Client Supabase browser-side. Lit la config depuis les variables NEXT_PUBLIC_*
 * (inlinées au build par Next.js). Ne JAMAIS importer ici une clé secrète.
 */
export function createBrowserClient() {
  const url =
    process.env.NEXT_PUBLIC_SUPABASE_URL ?? process.env.SUPABASE_URL
  const key =
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ??
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  if (!url || !key) {
    throw new Error(
      'Configuration Supabase publique manquante : NEXT_PUBLIC_SUPABASE_URL + NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY.',
    )
  }
  return createSSRBrowserClient<Database>(url, key)
}
