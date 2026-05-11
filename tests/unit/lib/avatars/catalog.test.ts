import { describe, it, expect } from 'vitest'
import { SAINTS_CATALOG, SAINTS_BY_SLUG, CATEGORIES } from '@/lib/avatars/saints-catalog'
import fs from 'node:fs'
import path from 'node:path'

describe('SAINTS_CATALOG', () => {
  it('has at least 32 saints', () => {
    expect(SAINTS_CATALOG.length).toBeGreaterThanOrEqual(32)
  })

  it('has unique slugs', () => {
    const slugs = SAINTS_CATALOG.map((s) => s.slug)
    const unique = new Set(slugs)
    expect(unique.size).toBe(slugs.length)
  })

  it('every saint has all required fields', () => {
    for (const s of SAINTS_CATALOG) {
      expect(s.slug).toBeTruthy()
      expect(s.nom).toBeTruthy()
      expect(s.nomCourt).toBeTruthy()
      expect(s.categorie).toBeTruthy()
      expect(s.genre).toMatch(/^[FM]$/)
      expect(s.siecle).toBeTypeOf('number')
      expect(s.feteJour).toBeGreaterThanOrEqual(1)
      expect(s.feteJour).toBeLessThanOrEqual(31)
      expect(s.feteMois).toBeGreaterThanOrEqual(1)
      expect(s.feteMois).toBeLessThanOrEqual(12)
      expect(Array.isArray(s.patronDe)).toBe(true)
      expect(Array.isArray(s.patronneParoisse)).toBe(true)
      expect(s.imageSrc).toBeTruthy()
      expect(s.source.url).toBeTruthy()
      expect(s.source.licence).toBeTruthy()
      expect(s.altText).toBeTruthy()
      expect(s.descriptionCourte).toBeTruthy()
      expect(Array.isArray(s.motsCles)).toBe(true)
    }
  })

  it('every category has at least 3 saints (except paroissial-local with 5)', () => {
    const counts: Record<string, number> = {}
    for (const s of SAINTS_CATALOG) {
      counts[s.categorie] = (counts[s.categorie] ?? 0) + 1
    }
    for (const cat of CATEGORIES) {
      if (cat === 'paroissial-local') {
        expect(counts[cat]).toBeGreaterThanOrEqual(5)
      } else {
        expect(counts[cat]).toBeGreaterThanOrEqual(3)
      }
    }
  })

  it('has balanced gender representation (at least 14 each)', () => {
    const femmes = SAINTS_CATALOG.filter((s) => s.genre === 'F').length
    const hommes = SAINTS_CATALOG.filter((s) => s.genre === 'M').length
    expect(femmes).toBeGreaterThanOrEqual(14)
    expect(hommes).toBeGreaterThanOrEqual(14)
  })

  it('SAINTS_BY_SLUG maps every slug correctly', () => {
    for (const s of SAINTS_CATALOG) {
      expect(SAINTS_BY_SLUG[s.slug]).toBe(s)
    }
  })

  it('every image file exists in public/avatars/saints', () => {
    const outDir = path.resolve(process.cwd(), 'public/avatars/saints')
    for (const s of SAINTS_CATALOG) {
      const basename = path.basename(s.imageSrc)
      const fullPath = path.join(outDir, basename)
      expect(fs.existsSync(fullPath), `missing image for ${s.slug}: ${basename}`).toBe(true)
    }
  })
})
