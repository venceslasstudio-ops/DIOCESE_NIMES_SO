import { describe, expect, it, vi } from 'vitest'

vi.mock('@/lib/env', () => ({
  getEnv: () => ({ NEXT_PUBLIC_SITE_URL: 'https://nimes-sud.test' }),
}))

import { getDigestRecipients } from '@/lib/notifications/digest-recipients'

function payloadWithUsers(users: unknown[]) {
  return {
    find: vi.fn(() => Promise.resolve({ docs: users, totalDocs: users.length })),
  }
}

describe('getDigestRecipients', () => {
  it('filtre opt-in, archived, email valide et digestEmail.enabled', async () => {
    const payload = payloadWithUsers([
      {
        id: 1,
        email: 'ok@example.com',
        nom: 'Samy Martin',
        archived: false,
        emailDigestOptIn: true,
        notifPrefs: { digestEmail: { enabled: true }, byParoisse: { bethleem: { enabled: true } } },
        paroisse: { slug: 'bethleem', nom: 'Bethléem', couleur: '#8B5CF6' },
        paroissesContrib: [{ slug: 'saint-pierre', nom: 'Saint-Pierre' }],
      },
      {
        id: 2,
        email: 'disabled@example.com',
        nom: 'Disabled',
        archived: false,
        emailDigestOptIn: true,
        notifPrefs: { digestEmail: { enabled: false }, byParoisse: {} },
      },
      {
        id: 3,
        email: 'not-an-email',
        nom: 'Invalid',
        archived: false,
        emailDigestOptIn: true,
        notifPrefs: { digestEmail: { enabled: true }, byParoisse: {} },
      },
    ])

    const recipients = await getDigestRecipients(payload)

    expect(recipients).toHaveLength(1)
    expect(recipients[0]).toMatchObject({
      id: 1,
      email: 'ok@example.com',
      firstName: 'Samy',
      paroissePrincipaleSlug: 'bethleem',
      followedParoisseSlugs: ['bethleem', 'saint-pierre'],
    })
  })

  it('tronque strictement à 2000 destinataires', async () => {
    const users = Array.from({ length: 2005 }, (_, index) => ({
      id: index + 1,
      email: `user${String(index)}@example.com`,
      nom: `User ${String(index)}`,
      archived: false,
      emailDigestOptIn: true,
      notifPrefs: { digestEmail: { enabled: true }, byParoisse: {} },
      paroisse: { slug: 'bethleem', nom: 'Bethléem' },
    }))
    const payload = payloadWithUsers(users)

    const recipients = await getDigestRecipients(payload)

    expect(recipients).toHaveLength(2000)
  })
})
