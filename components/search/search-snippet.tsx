import { renderHighlightedSnippet } from '@/lib/search/highlight-renderer'

interface SearchSnippetProps {
  html: string
}

export function SearchSnippet({ html }: SearchSnippetProps) {
  return <>{renderHighlightedSnippet(html)}</>
}
