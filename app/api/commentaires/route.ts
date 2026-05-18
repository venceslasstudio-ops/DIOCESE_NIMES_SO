import { NextResponse } from 'next/server'
import { z } from 'zod'
import { getPayload } from 'payload'

import configPromise from '@/payload.config'
import { createServerClient } from '@/lib/supabase/server'
import { getLogger } from '@/lib/logger'
import { getBadwordList } from '@/lib/moderation/get-badword-list'
import { checkBadwords } from '@/lib/moderation/badword-filter'

export const dynamic = 'force-dynamic'

const logger = getLogger({ requestId: 'system', route: 'commentaires-api' })

const postCommentaireSchema = z.object({
  annonce_id: z.number().int().positive(),
  contenu: z.string().min(1).max(2000),
})

export async function POST(request: Request) {
  try {
    const supabase = await createServerClient()
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser()

    if (authError || !user) {
      return NextResponse.json(
        { success: false, message: 'Vous devez être connecté pour commenter.' },
        { status: 401 },
      )
    }

    const body: unknown = await request.json()
    const parsed = postCommentaireSchema.safeParse(body)

    if (!parsed.success) {
      return NextResponse.json(
        { success: false, message: 'Données invalides.', errors: z.treeifyError(parsed.error) },
        { status: 400 },
      )
    }

    const { annonce_id, contenu } = parsed.data

    // Check moderation
    const payload = await getPayload({ config: configPromise })
    const badwordsList = await getBadwordList(payload)
    const { hasBadword, matches } = checkBadwords(contenu, badwordsList)

    const is_flagged = hasBadword

    if (hasBadword) {
      logger.info(
        {
          type: 'commentaire',
          targetId: 'new',
          matchCount: matches.length,
        },
        'Contenu auto-flaggé (commentaire)',
      )
    }

    // Insert comment using Supabase directly
    // eslint-disable-next-line @typescript-eslint/no-unsafe-assignment
    const { data: commentaire, error: insertError } = await supabase
      .from('commentaires')
      .insert({
        annonce_id,
        auteur_id: user.id,
        contenu,
        is_flagged,
      })
      .select()
      .single()

    if (insertError) {
      throw insertError
    }

    return NextResponse.json({
      success: true,
      message: 'Commentaire publié avec succès.',
      // eslint-disable-next-line @typescript-eslint/no-unsafe-assignment
      data: commentaire,
    })
  } catch (error) {
    logger.error({ error }, 'Erreur lors de la création du commentaire')
    return NextResponse.json(
      { success: false, message: 'Une erreur est survenue lors de la création du commentaire.' },
      { status: 500 },
    )
  }
}
