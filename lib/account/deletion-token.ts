import { z } from 'zod'

const deletionTokenSchema = z.object({
  userId: z.string(),
  email: z.email(),
  iat: z.number().optional(),
  exp: z.number().optional(),
})

export type DeletionTokenPayload = z.infer<typeof deletionTokenSchema>

function base64url(source: Uint8Array): string {
  let str = ''
  for (const byte of source) {
    str += String.fromCharCode(byte)
  }
  return btoa(str).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
}

function encodeJson(obj: unknown): string {
  return base64url(new TextEncoder().encode(JSON.stringify(obj)))
}

async function hmacSign(message: string, secret: string): Promise<string> {
  const encoder = new TextEncoder()
  const key = await crypto.subtle.importKey(
    'raw',
    encoder.encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign'],
  )
  const signature = await crypto.subtle.sign('HMAC', key, encoder.encode(message))
  return base64url(new Uint8Array(signature))
}

export async function signDeletionToken(
  userId: string,
  email: string,
  secret: string,
): Promise<string> {
  const header = encodeJson({ alg: 'HS256', typ: 'JWT' })
  const now = Math.floor(Date.now() / 1000)
  const payload = encodeJson({ userId, email, iat: now, exp: now + 24 * 3600 })
  const signature = await hmacSign(`${header}.${payload}`, secret)
  return `${header}.${payload}.${signature}`
}

export async function verifyDeletionToken(
  token: string,
  secret: string,
): Promise<DeletionTokenPayload> {
  const parts = token.split('.')
  if (parts.length !== 3) throw new Error('Invalid token format')

  const expectedSig = await hmacSign(`${parts[0] ?? ''}.${parts[1] ?? ''}`, secret)
  if (parts[2] !== expectedSig) throw new Error('Invalid token signature')

  const payloadPart = parts[1] ?? ''
  const payloadJson: unknown = JSON.parse(
    new TextDecoder().decode(
      Uint8Array.from(atob(payloadPart.replace(/-/g, '+').replace(/_/g, '/')), (c) =>
        c.charCodeAt(0),
      ),
    ),
  )
  const payload = deletionTokenSchema.parse(payloadJson)

  const now = Math.floor(Date.now() / 1000)
  if (payload.exp !== undefined && payload.exp < now - 60) {
    throw new Error('Token expired')
  }

  return payload
}
