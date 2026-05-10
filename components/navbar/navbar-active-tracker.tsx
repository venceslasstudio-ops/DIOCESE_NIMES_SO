'use client'

import { usePathname } from 'next/navigation'
import { useDeferredValue, useEffect } from 'react'

import { setActualPath } from './navbar-active-store'

// Leaf component: its sole job is to call usePathname() and push the value
// into the external store. Returning null means it never produces DOM and
// its re-renders never reach NavbarShell.
export function NavbarActiveTracker() {
  const pathname = usePathname()
  const deferred = useDeferredValue(pathname)

  useEffect(() => {
    setActualPath(deferred)
  }, [deferred])

  return null
}
