'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { Home, Megaphone, Shield, Users, Grid3X3 } from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import type { RoleId } from '@/lib/constants/roles'

type Tab = {
  id: string
  label: string
  href: string
  icon: LucideIcon
}

type CNavbarProps = {
  role?: RoleId
  badge?: Partial<Record<string, number>>
}

export function CNavbar({ role = 'pretre', badge = {} }: CNavbarProps) {
  const pathname = usePathname()

  let thirdTab: Tab
  if (role === 'moderateur' || role === 'super') {
    thirdTab = {
      id: 'moderation',
      label: 'Modération',
      href: '/moderation',
      icon: Shield,
    }
  } else if (role === 'pretre') {
    thirdTab = { id: 'equipe', label: 'Équipe', href: '/equipe', icon: Users }
  } else {
    thirdTab = {
      id: 'groupes',
      label: 'Groupes',
      href: '/groupes',
      icon: Users,
    }
  }

  const tabs: Tab[] = [
    { id: 'accueil', label: 'Accueil', href: '/', icon: Home },
    { id: 'contenu', label: 'Contenu', href: '/contenu', icon: Megaphone },
    thirdTab,
    { id: 'plus', label: 'Plus', href: '/plus', icon: Grid3X3 },
  ]

  const isActive = (href: string) => (href === '/' ? pathname === '/' : pathname.startsWith(href))

  return (
    <nav className="contrib-navbar">
      {tabs.map((t) => {
        const Icon = t.icon
        const active = isActive(t.href)
        const b = badge[t.id] || 0
        return (
          <Link
            key={t.id}
            href={t.href}
            style={{
              flex: 1,
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 2,
              color: active ? 'var(--c-primary)' : 'var(--c-text-muted)',
              fontSize: 10,
              fontWeight: 500,
              position: 'relative',
              height: '100%',
              textDecoration: 'none',
            }}
          >
            {active && (
              <span
                style={{
                  position: 'absolute',
                  inset: '7px 12px',
                  background: 'var(--c-sage-soft)',
                  borderRadius: 9999,
                  zIndex: -1,
                }}
              />
            )}
            <div style={{ position: 'relative' }}>
              <Icon size={21} fill={active ? 'currentColor' : 'none'} />
              {b > 0 && (
                <span
                  style={{
                    position: 'absolute',
                    top: -6,
                    right: -10,
                    minWidth: 14,
                    height: 14,
                    borderRadius: 9999,
                    background: 'var(--c-or)',
                    color: '#fff',
                    fontSize: 9,
                    fontWeight: 600,
                    display: 'grid',
                    placeItems: 'center',
                    padding: '0 4px',
                  }}
                >
                  {b > 99 ? '99+' : b}
                </span>
              )}
            </div>
            <span>{t.label}</span>
          </Link>
        )
      })}
    </nav>
  )
}
