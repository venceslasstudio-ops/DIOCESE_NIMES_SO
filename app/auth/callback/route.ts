import { NextResponse, type NextRequest } from 'next/server'

import { createServerClient } from '@/lib/supabase/server'

export const runtime = 'nodejs'

/**
 * Callback Magic Link / OAuth Supabase. Échange le code contre une session,
 * pose le cookie httpOnly, puis appelle l'endpoint interne `/api/auth/sync`
 * pour garantir la présence du user en Payload (idempotent), enfin redirige.
 */
export async function GET(request: NextRequest) {
  const url = request.nextUrl
  const code = url.searchParams.get('code')
  const next = url.searchParams.get('next') ?? '/'
  const errorDescription = url.searchParams.get('error_description')

  if (errorDescription) {
    const fail = url.clone()
    fail.pathname = '/connexion'
    fail.search = `?error=${encodeURIComponent(errorDescription)}`
    return NextResponse.redirect(fail)
  }

  if (!code) {
    const fail = url.clone()
    fail.pathname = '/connexion'
    fail.search = '?error=missing_code'
    return NextResponse.redirect(fail)
  }

  const supabase = await createServerClient()
  const { error } = await supabase.auth.exchangeCodeForSession(code)
  if (error) {
    const fail = url.clone()
    fail.pathname = '/connexion'
    fail.search = `?error=${encodeURIComponent(error.message)}`
    return NextResponse.redirect(fail)
  }

  // Sync user Payload (idempotent — couvre le cas où le trigger Postgres
  // n'aurait pas opéré, ex. user pré-existant créé avant l'install du trigger).
  const syncRes = await fetch(new URL('/api/auth/sync', url).toString(), {
    method: 'POST',
    headers: { cookie: request.headers.get('cookie') ?? '' },
  })
  let isNew = false
  if (syncRes.ok) {
    const body = (await syncRes.json().catch(() => ({}))) as { created?: boolean }
    isNew = body.created === true
  }

  // Filtre open-redirect : seul un chemin interne (commençant par "/" et
  // pas par "//" ou "/\") est accepté comme `next`. Sinon fallback "/".
  const safeNext =
    next.startsWith('/') && !next.startsWith('//') && !next.startsWith('/\\')
      ? next
      : '/'
  const dest = url.clone()
  dest.search = ''
  dest.pathname = isNew ? '/onboarding' : safeNext
  return NextResponse.redirect(dest)
}
