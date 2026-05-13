import { parseHTML } from 'linkedom'

import { getEnv } from '../../env'
import { logger } from '../../logger'
import type { CampagneSource, CampagnesProvider } from './provider'
import {
  SCRAPING_USER_AGENT,
  SELECTORS_FALLBACK,
  SELECTORS_V1,
  type ScrapingSelectors,
} from './scraping-selectors'

function extractMontant(text: string | null): number | undefined {
  if (!text) return undefined
  const match = /(\d+(?:[.,]\d+)?)/.exec(text.replace(/\s/g, ''))
  if (match?.[1] === undefined) return undefined
  const n = Number.parseFloat(match[1].replace(',', '.'))
  return Number.isNaN(n) ? undefined : n
}

function extractDate(text: string | null): Date | undefined {
  if (!text) return undefined
  // Formats : "12/01/2026", "2026-01-12", "12 janvier 2026"
  const iso = /(\d{4}-\d{2}-\d{2})/.exec(text)
  if (iso?.[1]) return new Date(iso[1])
  const fr = /(\d{2})\/(\d{2})\/(\d{4})/.exec(text)
  if (fr?.[1] && fr[2] && fr[3]) return new Date(`${fr[3]}-${fr[2]}-${fr[1]}`)
  const d = new Date(text)
  return Number.isNaN(d.getTime()) ? undefined : d
}

function guessCategorie(text: string | null): CampagneSource['categorie'] {
  if (!text) return 'autre'
  const t = text.toLowerCase()
  if (t.includes('denier')) return 'denier'
  if (t.includes('urgence') || t.includes('crise') || t.includes('secours')) return 'urgence'
  if (t.includes('mission') || t.includes('bénévolat') || t.includes('benevolat')) return 'mission'
  if (t.includes('projet') || t.includes('chantier') || t.includes('construction')) return 'projet'
  return 'autre'
}

function parseWithSelectors(
  html: string,
  selectors: ScrapingSelectors,
  baseUrl: string,
): CampagneSource[] {
  const { document } = parseHTML(html)
  const cards = document.querySelectorAll(selectors.campaignCard)
  const sources: CampagneSource[] = []

  for (const card of cards) {
    const titreEl = card.querySelector(selectors.titre)
    const titre = (titreEl?.textContent ?? '').trim()
    if (!titre) continue

    const resumeEl = card.querySelector(selectors.resume)
    const resume = (resumeEl?.textContent ?? '').trim().slice(0, 280)

    const imgEl = card.querySelector(selectors.imageUrl)
    let imageUrl: string | undefined
    if (imgEl) {
      const src = (imgEl.getAttribute('src') ?? imgEl.getAttribute('data-src') ?? '').trim()
      if (src) {
        try {
          imageUrl = new URL(src, baseUrl).href
        } catch {
          // URL invalide, on ignore
        }
      }
    }

    const linkEl = card.querySelector(selectors.urlOfficielle)
    let urlOfficielle = baseUrl
    if (linkEl) {
      const href = (linkEl.getAttribute('href') ?? '').trim()
      if (href) {
        try {
          urlOfficielle = new URL(href, baseUrl).href
        } catch {
          // fallback baseUrl
        }
      }
    }

    const goalEl = card.querySelector(selectors.montantCible)
    const montantCible = goalEl ? extractMontant(goalEl.textContent) : undefined

    const raisedEl = card.querySelector(selectors.montantCollecte)
    const montantCollecte = raisedEl ? extractMontant(raisedEl.textContent) : undefined

    const startEl = card.querySelector(selectors.dateDebut)
    const dateDebut = startEl ? extractDate(startEl.textContent) : undefined

    const endEl = card.querySelector(selectors.dateFin)
    const dateFin = endEl ? extractDate(endEl.textContent) : undefined

    const catEl = card.querySelector(selectors.categorie)
    const categorie = catEl ? guessCategorie(catEl.textContent) : guessCategorie(titre)

    // Génération d'un slug stable à partir du titre
    const slug = titre
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 80)

    sources.push({
      externalId: slug || `scrap-${sources.length}`,
      titre,
      slug,
      resume: resume || titre,
      imageUrl,
      urlOfficielle,
      montantCible,
      montantCollecte,
      dateDebut,
      dateFin,
      categorie,
      priorite: 0,
    })
  }

  return sources
}

export class ScrapingProvider implements CampagnesProvider {
  readonly name = 'scraping' as const

  private readonly url: string

  constructor(url: string) {
    this.url = url
  }

  async healthCheck(): Promise<{ ok: boolean; latencyMs: number }> {
    const start = Date.now()
    try {
      const ctrl = new AbortController()
      const timeout = setTimeout(() => {
        ctrl.abort()
      }, 5000)
      const res = await fetch(this.url, {
        method: 'HEAD',
        headers: { 'User-Agent': SCRAPING_USER_AGENT },
        signal: ctrl.signal,
      })
      clearTimeout(timeout)
      return { ok: res.ok, latencyMs: Date.now() - start }
    } catch {
      return { ok: false, latencyMs: Date.now() - start }
    }
  }

  async fetchActiveCampagnes(): Promise<CampagneSource[]> {
    const start = Date.now()
    logger.info({ url: this.url }, 'campagnes.scraping.fetch.start')

    const ctrl = new AbortController()
    const timeout = setTimeout(() => {
      ctrl.abort()
    }, 15000)

    try {
      const res = await fetch(this.url, {
        headers: {
          Accept: 'text/html',
          'User-Agent': SCRAPING_USER_AGENT,
        },
        signal: ctrl.signal,
      })
      clearTimeout(timeout)

      if (!res.ok) {
        throw new Error(`HTTP ${res.status} ${res.statusText}`)
      }

      const html = await res.text()

      // Essayer v1 d'abord, puis fallback
      let sources = parseWithSelectors(html, SELECTORS_V1, this.url)
      if (sources.length === 0) {
        logger.info({}, 'campagnes.scraping.fallback.v1-empty')
        sources = parseWithSelectors(html, SELECTORS_FALLBACK, this.url)
      }

      logger.info(
        { count: sources.length, durationMs: Date.now() - start },
        'campagnes.scraping.fetch.success',
      )
      return sources
    } catch (err) {
      clearTimeout(timeout)
      const error = err instanceof Error ? err : new Error(String(err))
      logger.error(
        { error: error.message, durationMs: Date.now() - start },
        'campagnes.scraping.fetch.error',
      )
      throw error
    }
  }
}

export function createScrapingProvider(): CampagnesProvider | null {
  const env = getEnv()
  const url = env.DIOCESE_CAMPAGNES_SCRAPING_URL
  if (!url) return null
  return new ScrapingProvider(url)
}
