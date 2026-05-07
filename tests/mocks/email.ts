import { vi } from 'vitest'

export const mockResend = () => ({
  emails: {
    send: vi.fn().mockResolvedValue({ data: { id: 'mock-email-id' }, error: null }),
  },
  contacts: {
    create: vi.fn().mockResolvedValue({ data: {}, error: null }),
    remove: vi.fn().mockResolvedValue({ data: {}, error: null }),
  },
  audiences: {
    list: vi.fn().mockResolvedValue({ data: { data: [] }, error: null }),
  },
})
