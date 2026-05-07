// Tests unitaires pour helpers Lexical — activés story 1.15.
// @ts-nocheck
import { describe, it, expect } from 'vitest'

describe.skip('extractPlainText', () => {
  it('extrait le texte brut des paragraphes', () => {})
  it('concatène les headings avec espace', () => {})
  it('retourne "" pour un contenu null/undefined', () => {})
  it('gère les linebreaks comme espaces', () => {})
})

describe.skip('truncate', () => {
  it('retourne le texte tel quel si ≤ max', () => {})
  it('coupe sur fin de mot si possible', () => {})
  it('coupe au max si pas d\'espace après 60%', () => {})
  it('retourne "…" pour max ≤ 0', () => {})
  it('ne laisse pas d\'espace trailing après …', () => {})
})
