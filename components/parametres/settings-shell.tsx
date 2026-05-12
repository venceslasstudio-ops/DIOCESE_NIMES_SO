import React from 'react'
import Link from 'next/link'
import { ChevronLeft } from 'lucide-react'

interface SettingsShellProps {
  title: string
  subtitle?: string
  children: React.ReactNode
}

export function SettingsShell({ title, subtitle, children }: SettingsShellProps) {
  return (
    <main className="mx-auto max-w-3xl px-4 py-8 md:py-12" role="main">
      <Link
        href="/parametres"
        prefetch
        className="mb-4 inline-flex items-center gap-1 text-sm text-[var(--color-text-primary)]/60 transition-colors hover:text-[var(--color-text-primary)]"
      >
        <ChevronLeft size={16} aria-hidden="true" />
        Paramètres
      </Link>

      <h1 className="font-display mb-1 text-3xl font-semibold text-[var(--color-text-primary)]">
        {title}
      </h1>
      {subtitle ? (
        <p className="mb-8 text-sm text-[var(--color-text-primary)]/60">{subtitle}</p>
      ) : null}

      {children}
    </main>
  )
}
