'use client'

import { createBrowserClient as createSSRBrowserClient } from '@supabase/ssr'

/**
 * Client Supabase browser-side pour l'app contributeur.
 * Lit la config depuis NEXT_PUBLIC_* (inlinées au build par Next.js).
 */
export function createBrowserClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL
  const key =
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  if (!url || !key) {
    throw new Error(
      '[contributeur/supabase] NEXT_PUBLIC_SUPABASE_URL + NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY manquantes.',
    )
  }
  return createSSRBrowserClient(url, key)
}
