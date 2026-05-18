import { NextResponse } from 'next/server'

import { getCurrentUser } from '@/lib/auth/getCurrentUser'
import { createAdminClient } from '@/lib/supabase/server'
import { checkKVRateLimit } from '@/lib/rate-limit/kv'

export const dynamic = 'force-dynamic'

const ALLOWED_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp'])
const MAX_SIZE_BYTES = 5 * 1024 * 1024 // 5 Mo

export async function POST(req: Request) {
  const user = await getCurrentUser()
  if (
    !user ||
    !['utilisateur-verifie', 'contributeur', 'moderateur', 'pretre', 'super-admin'].includes(
      typeof user.role === 'string' ? user.role : '',
    )
  ) {
    return new NextResponse('Unauthorized', { status: 401 })
  }

  const ip = req.headers.get('cf-connecting-ip') ?? 'unknown'
  const { allowed } = await checkKVRateLimit(`upload:pa:${ip}`, 10, 3600)
  if (!allowed) return new NextResponse('Too Many Requests', { status: 429 })

  const formData = await req.formData()
  const file = formData.get('file')
  if (!(file instanceof File)) return new NextResponse('No file', { status: 400 })

  if (!ALLOWED_TYPES.has(file.type)) return new NextResponse('Type non autorisé', { status: 400 })
  if (file.size > MAX_SIZE_BYTES)
    return new NextResponse('Fichier trop grand (max 5 Mo)', { status: 400 })

  const supabase = createAdminClient()
  const filename = `${String(user.id)}/${String(Date.now())}-${file.name.replace(/[^a-zA-Z0-9._-]/g, '_')}`
  const bytes = await file.arrayBuffer()

  const { data, error } = await supabase.storage.from('petites-annonces').upload(filename, bytes, {
    contentType: file.type,
    upsert: false,
  })

  if (error) return NextResponse.json({ error: error.message }, { status: 500 })

  const { data: urlData } = supabase.storage.from('petites-annonces').getPublicUrl(data.path)
  return NextResponse.json({ url: urlData.publicUrl, path: data.path, mediaId: null })
}
