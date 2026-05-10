import { SignJWT, jwtVerify } from 'jose'

import { getEnv } from '@/lib/env'

function getSecret(): Uint8Array {
  const secret = getEnv().INSCRIPTION_CANCEL_SECRET
  if (!secret) {
    throw new Error('INSCRIPTION_CANCEL_SECRET manquante')
  }
  return new TextEncoder().encode(secret)
}

export async function generateCancelToken(
  inscriptionId: string | number,
  utilisateurId: string,
): Promise<string> {
  const secret = getSecret()
  return new SignJWT({ inscriptionId: String(inscriptionId), utilisateurId })
    .setProtectedHeader({ alg: 'HS256' })
    .setExpirationTime('7d')
    .setIssuedAt()
    .sign(secret)
}

export async function verifyCancelToken(
  token: string,
): Promise<{ inscriptionId: string; utilisateurId: string }> {
  const secret = getSecret()
  const { payload } = await jwtVerify(token, secret, { clockTolerance: 60 })
  if (
    typeof payload.inscriptionId !== 'string' ||
    typeof payload.utilisateurId !== 'string'
  ) {
    throw new Error('Payload JWT invalide')
  }
  return { inscriptionId: payload.inscriptionId, utilisateurId: payload.utilisateurId }
}
