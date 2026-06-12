// Lexical minimal : texte brut → root > paragraphs > text.
// Même forme que scripts/seed/lib/lexical-from-markdown.ts ; validée par
// lib/payload/validate-lexical.ts — paragraph/text/linebreak autorisés.
// Extrait de app/actions/contributeur/publier.ts pour être partagé
// (composer /c/publier + transcription automatique des homélies).

export interface LexicalTextNode {
  type: 'text'
  text: string
  format: 0
  detail: 0
  mode: 'normal'
  style: ''
  version: 1
}

export interface LexicalParagraph {
  type: 'paragraph'
  children: (LexicalTextNode | { type: 'linebreak'; version: 1 })[]
  version: 1
  direction: null
  format: ''
  indent: 0
  textStyle: ''
  textFormat: 0
}

export interface LexicalDocument {
  root: Record<string, unknown>
}

/**
 * Convertit du texte brut en document Lexical minimal.
 *
 * - Les blocs séparés par une ligne vide deviennent des paragraphes.
 * - Les sauts de ligne simples deviennent des `linebreak` dans le paragraphe.
 * - Texte vide → un paragraphe vide (état Lexical valide).
 */
export function textToLexical(text: string): LexicalDocument {
  const paragraphs = text
    .replace(/\r\n/g, '\n')
    .split(/\n{2,}/)
    .map((p) => p.trim())
    .filter((p) => p.length > 0)

  const children: LexicalParagraph[] = (paragraphs.length > 0 ? paragraphs : ['']).map((p) => {
    const lines = p.split('\n')
    const nodes: LexicalParagraph['children'] = []
    lines.forEach((line, i) => {
      if (i > 0) nodes.push({ type: 'linebreak', version: 1 })
      nodes.push({
        type: 'text',
        text: line,
        format: 0,
        detail: 0,
        mode: 'normal',
        style: '',
        version: 1,
      })
    })
    return {
      type: 'paragraph',
      children: nodes,
      version: 1,
      direction: null,
      format: '',
      indent: 0,
      textStyle: '',
      textFormat: 0,
    }
  })

  return {
    root: { type: 'root', children, version: 1, direction: null, format: '', indent: 0 },
  }
}
