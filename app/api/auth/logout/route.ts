import { NextResponse, type NextRequest } from 'next/server'

import { createServerClient } from '@/lib/supabase/server'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

export async function POST(request: NextRequest) {
  const supabase = await createServerClient()
  await supabase.auth.signOut()
  const home = request.nextUrl.clone()
  home.pathname = '/'
  home.search = ''
  return NextResponse.redirect(home, { status: 303 })
}
