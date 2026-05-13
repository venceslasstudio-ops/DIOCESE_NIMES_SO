import type { CampagneSource, CampagnesProvider } from './provider'

export const noopProvider: CampagnesProvider = {
  name: 'noop',

  fetchActiveCampagnes(): Promise<CampagneSource[]> {
    return Promise.resolve([])
  },

  healthCheck(): Promise<{ ok: boolean; latencyMs: number }> {
    return Promise.resolve({ ok: true, latencyMs: 0 })
  },
}
