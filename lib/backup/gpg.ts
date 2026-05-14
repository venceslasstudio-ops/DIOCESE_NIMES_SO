import * as openpgp from 'openpgp'

/**
 * Chiffre des données binaires avec une clé publique GPG (openpgp.js).
 * Compatible Cloudflare Workers (Web Crypto sous-jacent).
 */
export async function encryptWithPublicKey(
  armoredPublicKey: string,
  data: Uint8Array,
): Promise<Uint8Array> {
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
