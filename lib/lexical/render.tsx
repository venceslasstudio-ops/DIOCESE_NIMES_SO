import { serializeLexicalToHtml, type LexicalRoot } from '../payload/lexical'

interface LexicalRendererProps {
  content: LexicalRoot
  className?: string
}

/**
 * Server-safe renderer Lexical → HTML.
 * Utilise `serializeLexicalToHtml` (DOMPurify + JSDOM) côté serveur
 * pour produire du HTML sanitizé, puis l'injecte via dangerouslySetInnerHTML.
 * À utiliser dans des Server Components (ISR / SSR).
 */
export function LexicalRenderer({ content, className }: LexicalRendererProps) {
  const html = serializeLexicalToHtml(content)
  if (!html) return null
  return <div className={className} dangerouslySetInnerHTML={{ __html: html }} />
}
