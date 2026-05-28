'use server'

import { redirect } from 'next/navigation'
import { createServerClient } from '@/lib/supabase/server'

/**
 * Server Action : déconnecte la session courante et redirige vers /login.
 */
export async function logout(): Promise<void> {
  const supabase = await createServerClient()
  await supabase.auth.signOut()
  redirect('/login')
}
