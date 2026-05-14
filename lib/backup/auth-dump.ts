import { createAdminClient } from '@/lib/supabase/server'

export interface AuthUserRecord {
  id: string
  email?: string
  phone?: string
  created_at: string
  updated_at: string
  email_confirmed_at?: string
  phone_confirmed_at?: string
  last_sign_in_at?: string
  app_metadata?: Record<string, unknown>
  user_metadata?: Record<string, unknown>
  identities?: unknown[]
  role?: string
  // Champs sensibles volontairement exclus : encrypted_password, confirmation_token, etc.
}

/**
 * Paginate l'API admin Supabase Auth et retourne tous les users
 * sous forme d'objets JSON sérialisables (sans secrets).
 */
export async function dumpAuthUsers(): Promise<AuthUserRecord[]> {
  const supabase = createAdminClient()
  const users: AuthUserRecord[] = []
  let page = 1
  const perPage = 1000
  let hasMore = true

  while (hasMore) {
    const { data, error } = await supabase.auth.admin.listUsers({
      page,
      perPage,
    })

    if (error) {
      throw new Error(`Supabase auth admin listUsers failed: ${error.message}`)
    }

    for (const u of data.users) {
      users.push({
        id: u.id,
        email: u.email ?? undefined,
        phone: u.phone ?? undefined,
        created_at: u.created_at,
        updated_at: u.updated_at ?? '',
        email_confirmed_at: u.email_confirmed_at ?? undefined,
        phone_confirmed_at: u.phone_confirmed_at ?? undefined,
        last_sign_in_at: u.last_sign_in_at ?? undefined,
        app_metadata: u.app_metadata,
        user_metadata: u.user_metadata,
        identities: u.identities ?? undefined,
        role: u.role ?? undefined,
      })
    }

    if (data.users.length < perPage) {
      hasMore = false
    } else {
      page++
    }
  }

  return users
}
