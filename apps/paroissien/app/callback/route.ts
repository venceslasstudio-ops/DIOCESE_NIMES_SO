import { NextResponse, type NextRequest } from 'next/server'

import { createServerClient, createAdminClient } from '@/lib/supabase/server'
import { getEnv } from '@/lib/env'

export const dynamic = 'force-dynamic'

/**
 * Callback Supabase magic link (PKCE flow).
 *
 * 1. Échange `?code=...` contre une session (cookies posés via createServerClient).
 * 2. Upsert best-effort de la ligne `utilisateurs` (Payload) avec rôle
 *    `utilisateur` si la clé service est exposée.
 * 3. Redirige vers `?next=...` (whitelisté) ou `/parametres` par défaut.
 */
export async function GET(request: NextRequest) {
  const { searchParams, origin } = request.nextUrl
  const code = searchParams.get('code')
  const next = searchParams.get('next') ?? '/parametres'

  if (!code) {
    return NextResponse.redirect(`${origin}/login?error=missing_code`)
  }

  const supabase = await createServerClient()
  const { data, error } = await supabase.auth.exchangeCodeForSession(code)
  if (error || !data.user) {
    // eslint-disable-next-line no-console
    console.error('[paroissien/callback] exchangeCodeForSession failed', error)
    return NextResponse.redirect(`${origin}/login?error=exchange_failed`)
  }

  // Upsert best-effort de la ligne `utilisateurs`.
  try {
    const env = getEnv()
    if (env.SUPABASE_SECRET_KEY) {
      const admin = createAdminClient()
      const { data: existing } = await admin
        .from('utilisateurs')
        .select('id')
        .eq('supabase_uid', data.user.id)
        .maybeSingle()

      if (!existing) {
        const fallbackName =
          (data.user.user_metadata?.full_name as string | undefined) ??
          data.user.email?.split('@')[0] ??
          'Paroissien'
        const { error: insertError } = await admin.from('utilisateurs').insert({
          supabase_uid: data.user.id,
          email: data.user.email ?? '',
          nom: fallbackName,
          role: 'utilisateur',
        })
        if (insertError) {
          // eslint-disable-next-line no-console
          console.warn('[paroissien/callback] insert utilisateurs failed', insertError)
        }
      }
    }
  } catch (err) {
    // eslint-disable-next-line no-console
    console.warn('[paroissien/callback] utilisateurs upsert skipped', err)
  }

  // Normalize `next` pour éviter les open redirects.
  const safeNext = next.startsWith('/') && !next.startsWith('//') ? next : '/parametres'
  return NextResponse.redirect(`${origin}${safeNext}`)
}
