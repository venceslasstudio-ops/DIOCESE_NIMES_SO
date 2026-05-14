import { describe, it, expect } from 'vitest'
import { loadYaml } from '../../../scripts/seed/lib/yaml-loader'
import { z } from 'zod'

describe('loadYaml', () => {
  it('throws when file does not exist', () => {
    expect(() => loadYaml('docs/seed-data/nonexistent.yaml')).toThrow()
  })

  it('parses existing yaml without schema', () => {
    const data = loadYaml('docs/seed-data/nde/intentions.yaml') as unknown[]
    expect(Array.isArray(data)).toBe(true)
    expect(data.length).toBeGreaterThan(0)
  })

  it('validates with zod schema', () => {
    const schema = z.object({ nom: z.string() })
    expect(() => loadYaml('docs/seed-data/nde/paroisse.yaml', schema)).not.toThrow()
  })
})
