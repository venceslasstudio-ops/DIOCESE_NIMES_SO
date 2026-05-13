// @ts-nocheck
/**
 * Convertit un contenu Lexical (JSON) en texte brut.
 * Exclut explicitement les liens, images, code, équations.
 * Utilisé pour les extraits d'annonces dans la feuille paroissiale PDF.
 */

interface LexicalNode {
  type: string
  text?: string
  children?: LexicalNode[]
  [key: string]: unknown
}

interface LexicalRoot {
  root: {
    children: LexicalNode[]
  }
}

function extractTextFromNode(node: LexicalNode): string {
  if (node.type === 'text' && typeof node.text === 'string') {
    return node.text
  }

  // Exclure les types non désirés
  const excludedTypes = ['link', 'image', 'code', 'equation', 'inline-image', 'bookmark']
  if (excludedTypes.includes(node.type)) {
    return ''
  }

  if (node.children && Array.isArray(node.children)) {
    return node.children.map(extractTextFromNode).join('')
  }

  return ''
}

export function lexicalToText(value: unknown): string {
  if (!value || typeof value !== 'object') return ''

  const root = value as LexicalRoot
  // eslint-disable-next-line @typescript-eslint/no-unnecessary-condition
  if (!root.root || !Array.isArray(root.root.children)) return ''

  const paragraphs: string[] = []

  for (const child of root.root.children) {
    const text = extractTextFromNode(child).trim()
    if (text) {
      paragraphs.push(text)
    }
  }

  return paragraphs.join('\n')
}

export function lexicalToPlainExtrait(value: unknown, maxChars = 140): string {
  const text = lexicalToText(value)
  if (text.length <= maxChars) return text
  return text.slice(0, maxChars).trim() + '…'
}
