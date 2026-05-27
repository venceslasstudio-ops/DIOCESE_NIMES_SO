/**
 * GPG (openpgp.js) helper — chiffrement des backups.
 *
 * ⚠️ openpgp pèse ≈ 600 KiB dans le bundle worker ; il n'est utilisé que
 * par les crons /api/cron/backup-storage et /api/cron/backup-auth (peu
 * souvent et seulement quand GPG_PUBLIC_KEY est configuré). On lazy-import
 * pour ne pas alourdir les requêtes user-facing.
 *
 * Compatible Cloudflare Workers (Web Crypto sous-jacent).
 */

import type * as OpenPGPModule from 'openpgp'
type OpenPGP = typeof OpenPGPModule

let _openpgp: OpenPGP | null = null
let _loading: Promise<OpenPGP> | null = null

async function getOpenpgp(): Promise<OpenPGP> {
  if (_openpgp) return _openpgp
  if (_loading) return _loading
  _loading = import('openpgp').then((m) => {
    _openpgp = m
    return m
  })
  return _loading
}

export async function encryptWithPublicKey(
  armoredPublicKey: string,
  data: Uint8Array,
): Promise<Uint8Array> {
  const openpgp = await getOpenpgp()
  const publicKey = await openpgp.readKey({ armoredKey: armoredPublicKey })
  const message = await openpgp.createMessage({ binary: data })
  const encrypted = await openpgp.encrypt({
    message,
    encryptionKeys: publicKey,
    format: 'binary',
  })
  return new Uint8Array(encrypted as ArrayBuffer)
}

/**
 * Déchiffre des données binaires avec une clé privée GPG.
 * Nécessite la passphrase. À utiliser côté script local uniquement
 * (jamais dans un Worker — la clé privée reste hors déploiement).
 */
export async function decryptWithPrivateKey(
  armoredPrivateKey: string,
  passphrase: string,
  encryptedData: Uint8Array,
): Promise<Uint8Array> {
  const openpgp = await getOpenpgp()
  const privateKey = await openpgp.decryptKey({
    privateKey: await openpgp.readPrivateKey({ armoredKey: armoredPrivateKey }),
    passphrase,
  })
  const message = await openpgp.readMessage({ binaryMessage: encryptedData })
  const { data: decrypted } = await openpgp.decrypt({
    message,
    decryptionKeys: privateKey,
    format: 'binary',
  })
  return new Uint8Array(decrypted as ArrayBuffer)
}
