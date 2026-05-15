import { describe, expect, it } from 'vitest'

import { DigestRuns } from '@/collections/DigestRuns'

function reqUser(role?: string) {
  return { req: { user: role ? { role, id: 1 } : null } }
}

describe('Collection DigestRuns', () => {
  it('déclare les champs et index essentiels', () => {
    const fields = DigestRuns.fields.map((field) =>
      typeof field === 'object' && 'name' in field ? field.name : '',
    )

    expect(DigestRuns.slug).toBe('digest-runs')
    expect(DigestRuns.indexes).toEqual(
      expect.arrayContaining([{ fields: ['weekISO'], unique: true }]),
    )
    expect(fields).toEqual(
      expect.arrayContaining([
        'weekISO',
        'composedAt',
        'validatedAt',
        'sentAt',
        'status',
        'validatedBy',
        'cancelledReason',
        'recipientsCount',
        'errorCount',
        'successCount',
        'previewSnapshot',
        'pilotRecipientIds',
      ]),
    )
  })

  it('autorise read staff, update super-admin et interdit delete', () => {
    expect(DigestRuns.access?.read?.(reqUser('super-admin') as never)).toBe(true)
    expect(DigestRuns.access?.read?.(reqUser('pretre') as never)).toBe(true)
    expect(DigestRuns.access?.read?.(reqUser('moderateur') as never)).toBe(true)
    expect(DigestRuns.access?.read?.(reqUser('utilisateur') as never)).toBe(false)
    expect(DigestRuns.access?.update?.(reqUser('super-admin') as never)).toBe(true)
    expect(DigestRuns.access?.update?.(reqUser('pretre') as never)).toBe(false)
    expect(DigestRuns.access?.delete?.(reqUser('super-admin') as never)).toBe(false)
  })
})
