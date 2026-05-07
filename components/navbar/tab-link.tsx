'use client'

import Link from 'next/link'
import type { KeyboardEvent, MouseEvent, ReactNode, Ref } from 'react'

interface Props {
  href: string
  label: string
  active: boolean
  children: ReactNode
  /** Click handler (utilise par story 1.11 pour optimistic state). */
  onNavigate?: (href: string) => void
  onKeyDown?: (e: KeyboardEvent<HTMLAnchorElement>) => void
  linkRef?: Ref<HTMLAnchorElement>
}

export function TabLink({ href, label, active, children, onNavigate, onKeyDown, linkRef }: Props) {
  const handleClick = (event: MouseEvent<HTMLAnchorElement>) => {
    if (
      event.defaultPrevented ||
      event.button !== 0 ||
      event.metaKey ||
      event.ctrlKey ||
      event.shiftKey ||
      event.altKey
    ) {
      return
    }
    onNavigate?.(href)
  }

  return (
    <Link
      href={href}
      ref={linkRef}
      prefetch
      aria-label={label}
      aria-current={active ? 'page' : undefined}
      onClick={handleClick}
      onKeyDown={onKeyDown}
      className={[
        'group relative flex flex-1 flex-col items-center justify-center gap-1 rounded-md px-2 py-1',
        'text-[var(--color-text-primary)] transition-colors duration-150',
        'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)]',
        'focus-visible:ring-offset-2 focus-visible:[--tw-ring-offset-color:var(--color-background)]',
        active ? 'text-[var(--color-primary)]' : 'opacity-80 hover:opacity-100',
      ].join(' ')}
    >
      <span className="relative flex h-6 w-6 items-center justify-center">{children}</span>
      <span className="text-[11px] leading-none">{label}</span>
    </Link>
  )
}
