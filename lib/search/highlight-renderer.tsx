import type { ReactNode } from 'react'

const EM_RE = /<em>(.*?)<\/em>/g

/**
 * Renders a Meilisearch highlighted snippet safely without dangerouslySetInnerHTML.
 * Splits on <em>...</em> tags and renders highlighted spans via React.
 * All text outside <em> tags is naturally escaped by React.
 */
export function renderHighlightedSnippet(text: string): ReactNode {
  if (!text) return null

  const parts: ReactNode[] = []
  let lastIndex = 0
  let match: RegExpExecArray | null
  let key = 0

  // Reset regex state
  EM_RE.lastIndex = 0

  while ((match = EM_RE.exec(text)) !== null) {
    // Text before the match
    if (match.index > lastIndex) {
      parts.push(text.slice(lastIndex, match.index))
    }
    // Highlighted text (safe: React escapes children)
    parts.push(
      <span key={key++} className="rounded-sm bg-yellow-200/40 font-medium">
        {match[1]}
      </span>,
    )
    lastIndex = EM_RE.lastIndex
  }

  // Remaining text after last match
  if (lastIndex < text.length) {
    parts.push(text.slice(lastIndex))
  }

  return parts.length > 0 ? <>{parts}</> : text
}

/**
 * Strips <em> tags from a highlighted string, returning plain text.
 */
export function stripHighlightTags(text: string): string {
  return text.replace(EM_RE, '$1')
}
