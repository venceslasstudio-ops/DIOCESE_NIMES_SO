import { vi } from 'vitest'
import type { Payload } from 'payload'

export const mockPayload = (): Partial<Payload> => ({
  find: vi.fn(),
  findByID: vi.fn(),
  create: vi.fn(),
  update: vi.fn(),
  delete: vi.fn(),
  findGlobal: vi.fn(),
  updateGlobal: vi.fn(),
  count: vi.fn(),
})

export const mockPaginatedResult = <T>(docs: T[], total = docs.length) => ({
  docs,
  totalDocs: total,
  limit: 10,
  totalPages: Math.ceil(total / 10),
  page: 1,
  pagingCounter: 1,
  hasPrevPage: false,
  hasNextPage: false,
  prevPage: null,
  nextPage: null,
})
