import { describe, it, expect, vi } from 'vitest'

const {
  mockEncrypt,
  mockDecrypt,
  mockReadKey,
  mockCreateMessage,
  mockReadPrivateKey,
  mockDecryptKey,
  mockReadMessage,
} = vi.hoisted(() => ({
  mockEncrypt: vi.fn(),
  mockDecrypt: vi.fn(),
  mockReadKey: vi.fn(),
  mockCreateMessage: vi.fn(),
  mockReadPrivateKey: vi.fn(),
  mockDecryptKey: vi.fn(),
  mockReadMessage: vi.fn(),
}))

vi.mock('openpgp', () => ({
  readKey: mockReadKey,
  createMessage: mockCreateMessage,
  encrypt: mockEncrypt,
  readPrivateKey: mockReadPrivateKey,
  decryptKey: mockDecryptKey,
  readMessage: mockReadMessage,
  decrypt: mockDecrypt,
}))

import { encryptWithPublicKey, decryptWithPrivateKey } from '@/lib/backup/gpg'

describe('encryptWithPublicKey', () => {
  it('encrypts binary data with a public key', async () => {
    const publicKeyObj = { armored: 'pub' }
    const messageObj = { binary: new Uint8Array([1, 2, 3]) }
    const encryptedArray = new Uint8Array([4, 5, 6])

    mockReadKey.mockResolvedValue(publicKeyObj)
    mockCreateMessage.mockResolvedValue(messageObj)
    mockEncrypt.mockResolvedValue(encryptedArray.buffer)

    const result = await encryptWithPublicKey(
      '-----BEGIN PGP PUBLIC KEY BLOCK-----\ntest\n-----END PGP PUBLIC KEY BLOCK-----',
      new Uint8Array([1, 2, 3]),
    )

    expect(mockReadKey).toHaveBeenCalledWith({
      armoredKey: expect.stringContaining('BEGIN PGP PUBLIC KEY BLOCK'),
    })
    expect(mockCreateMessage).toHaveBeenCalledWith({ binary: expect.any(Uint8Array) })
    expect(mockEncrypt).toHaveBeenCalledWith({
      message: messageObj,
      encryptionKeys: publicKeyObj,
      format: 'binary',
    })
    expect(result).toEqual(new Uint8Array([4, 5, 6]))
  })
})

describe('decryptWithPrivateKey', () => {
  it('decrypts data with a private key and passphrase', async () => {
    const privateKeyObj = { armored: 'priv' }
    const decryptedKeyObj = { armored: 'decrypted' }
    const messageObj = { binary: new Uint8Array([4, 5, 6]) }
    const decryptedData = new Uint8Array([1, 2, 3])

    mockReadPrivateKey.mockResolvedValue(privateKeyObj)
    mockDecryptKey.mockResolvedValue(decryptedKeyObj)
    mockReadMessage.mockResolvedValue(messageObj)
    mockDecrypt.mockResolvedValue({ data: decryptedData.buffer })

    const result = await decryptWithPrivateKey('priv-key', 'passphrase', new Uint8Array([4, 5, 6]))

    expect(mockDecryptKey).toHaveBeenCalledWith({
      privateKey: privateKeyObj,
      passphrase: 'passphrase',
    })
    expect(mockDecrypt).toHaveBeenCalledWith({
      message: messageObj,
      decryptionKeys: decryptedKeyObj,
      format: 'binary',
    })
    expect(result).toEqual(new Uint8Array([1, 2, 3]))
  })
})
