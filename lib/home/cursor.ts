import { z } from 'zod'

const ISO_RE = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}/

const HomeCursorSchema = z.object({
  date: z.string().regex(ISO_RE, 'date doit être au format ISO8601'),
  id: z.number().int().positive(),
})

export type HomeCursor = z.infer<typeof HomeCursorSchema>

export function encodeHomeCursor(cursor: HomeCursor): string {
  return Buffer.from(JSON.stringify(cursor)).toString('base64url')
}

export function decodeHomeCursor(raw: string | null | undefined): HomeCursor | null {
  if (!raw || raw.length > 512) return null
  try {
    const json = Buffer.from(raw, 'base64url').toString('utf-8')
    const parsed = JSON.parse(json) as unknown
    return HomeCursorSchema.parse(parsed)
  } catch {
    return null
  }
}
