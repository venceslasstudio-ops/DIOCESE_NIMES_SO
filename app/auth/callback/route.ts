import { NextResponse, type NextRequest } from 'next/server'
import { getPayload } from 'payload'
import config from '@payload-config'

import { createServerClient } from '@/lib/supabase/server'

export const runtime = 'nodejs'

/**
 * Callback Magic Link / OAuth Supabase. Échange le code contre une session,
 * pose le cookie httpOnly, synchronise le user Payload, puis redirige.
 *
 * La synchronisation se fait directement via l'instance supabase courante —
 * qui a la session en mémoire après exchangeCodeForSession. Un fetch HTTP vers
 * /api/auth/sync utiliserait les cookies de la requête entrante (antérieurs à
 * l'échange) et recevrait un 401 systématique.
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

  // Sync utilisateur Payload directement (instance supabase déjà authentifiée).
  let needsOnboarding = false
  try {
    const {
      data: { user: sbUser },
    } = await supabase.auth.getUser()
    if (sbUser?.email) {
      const payload = await getPayload({ config })
      const existing = await payload.find({
        collection: 'utilisateurs',
        where: { supabase_uid: { equals: sbUser.id } },
        limit: 1,
        overrideAccess: true,
      })
      if (existing.docs[0]) {
        const doc = existing.docs[0]
        if (doc.email !== sbUser.email) {
          await payload.update({
            collection: 'utilisateurs',
            id: doc.id,
            data: { email: sbUser.email },
            overrideAccess: true,
          })
        }
        needsOnboarding = !doc.paroisse || !doc.acceptedCguVersion
      } else {
        const meta = sbUser.user_metadata as { full_name?: string; name?: string }
        const nom = meta.full_name ?? meta.name ?? sbUser.email
        await payload.create({
          collection: 'utilisateurs',
          data: {
            supabase_uid: sbUser.id,
            email: sbUser.email,
            nom,
            role: 'utilisateur',
            verifie: false,
          },
          overrideAccess: true,
        })
        needsOnboarding = true
      }
    }
  } catch {
    // Non bloquant : si le sync échoue, l'utilisateur est redirigé normalement.
    // La prochaine requête sur une page protégée déclenchera /api/auth/sync.
  }

  // Filtre open-redirect : seul un chemin interne (commençant par "/" et
  // pas par "//" ou "/\") est accepté comme `next`. Sinon fallback "/".
  const safeNext =
    next.startsWith('/') && !next.startsWith('//') && !next.startsWith('/\\') ? next : '/'

  const dest = url.clone()
  dest.search = ''

  if (needsOnboarding) {
    dest.pathname = '/onboarding'
    dest.search = safeNext !== '/' ? `?next=${encodeURIComponent(safeNext)}` : ''
  } else {
    dest.pathname = safeNext
  }

  return NextResponse.redirect(dest)
}
