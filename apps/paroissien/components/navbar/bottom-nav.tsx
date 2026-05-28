'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import type { ReactNode } from 'react'
import { IconHome, IconCandle, IconPeople, IconChurch, IconCog } from './nav-icons'

type Tab = {
  id: string
  label: string
  href: string
  icon: ReactNode
}

const TABS: Tab[] = [
  { id: 'accueil', label: 'Accueil', href: '/', icon: <IconHome /> },
  { id: 'prier', label: 'Prier', href: '/prier', icon: <IconCandle /> },
  { id: 'communaute', label: 'Communauté', href: '/communaute', icon: <IconPeople /> },
  { id: 'vie-paroisse', label: 'Vie paroissiale', href: '/vie-paroisse', icon: <IconChurch /> },
  { id: 'parametres', label: 'Paramètres', href: '/parametres', icon: <IconCog /> },
]

function isActive(pathname: string, href: string): boolean {
  if (href === '/') return pathname === '/'
  return pathname === href || pathname.startsWith(`${href}/`)
}

export function BottomNav({ badges = {} }: { badges?: Partial<Record<string, number>> }) {
  const pathname = usePathname() ?? '/'
  return (
    <nav className="paroissien-navbar" aria-label="Navigation principale">
      {TABS.map((t) => {
        const active = isActive(pathname, t.href)
        const badge = badges[t.id] ?? 0
        return (
          <Link
            key={t.id}
            href={t.href}
            className="paroissien-tab"
            data-active={active ? 'true' : 'false'}
            aria-current={active ? 'page' : undefined}
            aria-label={t.label}
          >
            <div style={{ position: 'relative', display: 'flex' }}>
              {t.icon}
              {badge > 0 ? <span className="badge">{badge > 99 ? '99+' : badge}</span> : null}
            </div>
            <span>{t.label}</span>
          </Link>
        )
      })}
    </nav>
  )
}
