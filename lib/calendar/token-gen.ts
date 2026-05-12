import { randomBytes } from 'crypto'

const TOKEN_LENGTH_CHARS = 32

export function generateCalendarToken(): string {
  // 24 bytes = 192 bits → base64url encode → 32 chars
  return randomBytes(24).toString('base64url')
}

export function maskToken(token: string): string {
  if (token.length <= 4) return '****'
  return `${token.slice(0, 4)}...`
}

export function isValidTokenFormat(token: string): boolean {
  return (
    typeof token === 'string' &&
    token.length === TOKEN_LENGTH_CHARS &&
    /^[A-Za-z0-9_-]+$/.test(token)
  )
}
