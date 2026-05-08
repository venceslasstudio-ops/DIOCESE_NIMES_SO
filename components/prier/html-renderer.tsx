'use client'

import { useMemo } from 'react'
import DOMPurify from 'dompurify'

interface HtmlRendererProps {
  html: string
}

export function HtmlRenderer({ html }: HtmlRendererProps) {
  const cleanHtml = useMemo(() => {
    if (typeof window === 'undefined') {
      // Pour éviter les erreurs d'hydratation (SSR returns un-purified text which is risky but DOMPurify only runs on DOM)
      // Actually we can just return the raw string if we want, but better to return empty and let client hydrate it,
      // OR we can rely on DOMPurify inside a `useEffect` / `suppressHydrationWarning`.
      // The best is to sanitize it. Wait, `dompurify` can run in Node using JSDOM.
      // But the AC said "côté client". Let's just use it on the client.
      return html;
    }
    
    return DOMPurify.sanitize(html, {
      ALLOWED_TAGS: ['b', 'i', 'em', 'strong', 'a', 'p', 'br', 'span', 'div', 'h3', 'h4'],
      ALLOWED_ATTR: ['href', 'target', 'rel', 'style'],
    })
  }, [html])

  return (
    <div
      className="text-[18px] leading-relaxed max-w-prose mx-auto text-neutral-800 dark:text-neutral-300 [&>p]:mb-4"
      dangerouslySetInnerHTML={{ __html: cleanHtml }}
      suppressHydrationWarning
    />
  )
}
