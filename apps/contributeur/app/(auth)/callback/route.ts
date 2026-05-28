import { NextResponse, type NextRequest } from 'next/server'
import { createServerClient } from '@/lib/supabase/server'
import { createAdminClient } from '@/lib/supabase/server'
import { getEnv } from '@/lib/env'

export const dynamic = 'force-dynamic'

/**
 * Callback Supabase magic link.
 *
 * Handles `?code=...&next=/...` (PKCE flow). Sur succès :
 * 1. Échange le code contre une session (cookies posés via createServerClient)
 * 2. Upsert la ligne `utilisateurs` (Payload) si absente (role 'utilisateur'
 *    par défaut — l'admin promeut ensuite manuellement).
 * 3. Redirige vers `next` ou `/`.
 */
export async function GET(request: NextRequest) {
  const { searchParams, origin } = request.nextUrl
  const code = searchParams.get('code')
  const next = searchParams.get('next') ?? '/'

  if (!code) {
    return NextResponse.redirect(`${origin}/login?error=missing_code`)
  }

  const supabase = await createServerClient()
  const { data, error } = await supabase.auth.exchangeCodeForSession(code)
  if (error || !data.user) {
    // eslint-disable-next-line no-console
    console.error('[contributeur/callback] exchangeCodeForSession failed', error)
    return NextResponse.redirect(`${origin}/login?error=exchange_failed`)
  }

  // Upsert ligne `utilisateurs` métier — best-effort, ne bloque pas la
  // redirection si SUPABASE_SECRET_KEY n'est pas dispo (RLS gérera).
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
          'Nouveau contributeur'
        const { error: insertError } = await admin.from('utilisateurs').insert({
          supabase_uid: data.user.id,
          email: data.user.email ?? '',
          nom: fallbackName,
          role: 'utilisateur',
        })
        if (insertError) {
          // eslint-disable-next-line no-console
          console.warn('[contributeur/callback] insert utilisateurs failed', insertError)
        }
      }
    }
  } catch (err) {
    // eslint-disable-next-line no-console
    console.warn('[contributeur/callback] utilisateurs upsert skipped', err)
  }

  // Normalize `next` pour éviter les open redirects.
  const safeNext = next.startsWith('/') && !next.startsWith('//') ? next : '/'
  return NextResponse.redirect(`${origin}${safeNext}`)
}
