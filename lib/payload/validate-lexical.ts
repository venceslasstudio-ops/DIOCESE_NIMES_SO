import type { LexicalNode } from './lexical'

const MAX_LEXICAL_BYTES = 50 * 1024 // 50 KB
const MAX_DEPTH = 8

// heading n'est pas dans annonceFeatures (pas de HeadingFeature) — rejeté défensivement
const ALLOWED_NODE_TYPES = new Set([
  'root',
  'paragraph',
  'list',
  'listitem',
  'quote',
  'link',
  'text',
  'upload',
  'linebreak',
])

function checkDepth(nodes: LexicalNode[] | undefined, depth: number): void {
  if (depth > MAX_DEPTH) {
    throw new Error(`Lexical JSON trop profond (max ${String(MAX_DEPTH)} niveaux).`)
  }
  for (const node of nodes ?? []) {
    if (node.type && !ALLOWED_NODE_TYPES.has(node.type)) {
      throw new Error(`Type de nœud Lexical interdit : "${node.type}".`)
    }
    if (Array.isArray(node.children)) {
      checkDepth(node.children, depth + 1)
    }
  }
}

export function validateLexicalJson(value: unknown): void {
  if (value === null || value === undefined) return

  const json = JSON.stringify(value)
  if (Buffer.byteLength(json, 'utf8') > MAX_LEXICAL_BYTES) {
    throw new Error(`Contenu Lexical trop volumineux (max ${String(MAX_LEXICAL_BYTES / 1024)} KB).`)
  }

  const root = (value as { root?: { children?: LexicalNode[] } }).root
  if (!root) return

  checkDepth(root.children, 1)
}
