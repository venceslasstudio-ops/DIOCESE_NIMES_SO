import { NextResponse } from 'next/server'
import { getPayload } from 'payload'
import { z } from 'zod'

import configPromise from '@/payload.config'
import { createServerClient } from '@/lib/supabase/server'
import { isModerateur, isSuperAdmin, isPretre } from '@/lib/payload/access'
import { getBadwordList } from '@/lib/moderation/get-badword-list'
import { checkBadwords } from '@/lib/moderation/badword-filter'

const testSchema = z.object({
  text: z.string().min(1).max(5000),
})

export async function POST(request: Request) {
  try {
    const supabase = await createServerClient()
    const { data: { user }, error: authError } = await supabase.auth.getUser()

    if (authError || !user) {
      return NextResponse.json({ success: false, message: 'Non autorisé.' }, { status: 401 })
    }

    const payload = await getPayload({ config: configPromise })
    
    // Auth check pour l'admin
    const fullUser = await payload.findByID({
      collection: 'utilisateurs',
      id: user.id
    })

    if (!fullUser || (!isSuperAdmin(fullUser) && !isPretre(fullUser) && !isModerateur(fullUser))) {
      return NextResponse.json({ success: false, message: 'Accès refusé.' }, { status: 403 })
    }

    const body = await request.json()
    const parsed = testSchema.safeParse(body)

    if (!parsed.success) {
      return NextResponse.json(
        { success: false, message: 'Texte invalide.' },
        { status: 400 }
      )
    }

    const badwordsList = await getBadwordList(payload)
    const result = checkBadwords(parsed.data.text, badwordsList)

    return NextResponse.json(result)
  } catch (error) {
    return NextResponse.json(
      { success: false, message: 'Erreur interne.' },
      { status: 500 }
    )
  }
}
