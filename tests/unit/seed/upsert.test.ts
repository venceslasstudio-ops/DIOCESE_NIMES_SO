import { describe, it, expect, vi } from 'vitest'
import { upsertBySlug } from '../../../scripts/seed/lib/upsert'
import type { BasePayload } from 'payload'

describe('upsertBySlug', () => {
  it('creates when doc does not exist', async () => {
    const mockPayload = {
      find: vi.fn().mockResolvedValue({ docs: [] }),
      create: vi.fn().mockResolvedValue({ id: 42 }),
      logger: { info: vi.fn() },
    } as unknown as BasePayload

    const result = await upsertBySlug(mockPayload, 'paroisses', 'test-slug', { nom: 'Test' })
    expect(result.operation).toBe('created')
    expect(result.id).toBe(42)
  })

  it('skips when doc exists and force=false', async () => {
    const mockPayload = {
      find: vi.fn().mockResolvedValue({ docs: [{ id: 1 }] }),
      logger: { info: vi.fn() },
    } as unknown as BasePayload

    const result = await upsertBySlug(mockPayload, 'paroisses', 'test-slug', { nom: 'Test' })
    expect(result.operation).toBe('skipped')
    expect(result.id).toBe(1)
  })
})
