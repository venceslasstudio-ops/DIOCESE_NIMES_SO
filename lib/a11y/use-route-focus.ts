'use client'

import { useEffect, useRef } from 'react'
import { usePathname, useSearchParams } from 'next/navigation'

/**
 * On route change, move focus to the page's <h1 id="main-title">
 * and announce the new page title to screen readers.
 */
export function useRouteFocus(announcerId = 'route-announcer') {
  const pathname = usePathname()
  const searchParams = useSearchParams()
  const prevPathRef = useRef<string | null>(null)
  const prevH1Ref = useRef<HTMLElement | null>(null)

  useEffect(() => {
    const query = searchParams.toString()
    const currentPath = `${pathname}${query ? `?${query}` : ''}`
    if (prevPathRef.current === null) {
      prevPathRef.current = currentPath
      return
    }
    if (prevPathRef.current === currentPath) return
    prevPathRef.current = currentPath

    // Small delay to let DOM settle after transition
    const timer = setTimeout(() => {
      // Clean up previous h1 tabindex if we set it
      if (prevH1Ref.current) {
        prevH1Ref.current.removeAttribute('tabindex')
        prevH1Ref.current = null
      }

      const h1 =
        document.querySelector<HTMLElement>('h1#main-title') ??
        document.querySelector<HTMLElement>('h1')
      if (h1) {
        h1.setAttribute('tabindex', '-1')
        h1.focus({ preventScroll: true })
        prevH1Ref.current = h1
      }

      // Announce route change
      const announcer = document.getElementById(announcerId)
      if (announcer) {
        const title = document.title.replace(/ — .*/, '')
        announcer.textContent = `Navigation vers ${title}`
        setTimeout(() => {
          announcer.textContent = ''
        }, 1000)
      }
    }, 150)

    return () => {
      clearTimeout(timer)
    }
  }, [pathname, searchParams, announcerId])
}
