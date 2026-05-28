'use client'

import type { ReactNode } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { Bell, ChevronLeft } from 'lucide-react'
import { Logo } from './logo'
import { Avatar } from '@/components/ui/avatar'
import { useShellUser } from './user-context'

type CTopBarProps = {
  back?: boolean
  title?: string
  subtitle?: string
  badge?: number
  action?: ReactNode
  user?: { name: string; color?: string }
}

export function CTopBar({
  back = false,
  title,
  subtitle,
  badge = 0,
  action,
  user: userProp,
}: CTopBarProps) {
  const shellUser = useShellUser()
  const user = userProp ?? {
    name: shellUser?.name ?? 'Contributeur',
    color: 'var(--p-bethleem)',
  }
  const router = useRouter()
  return (
    <div
      style={{
        padding: '8px 14px 10px',
        display: 'flex',
        alignItems: 'center',
        gap: 10,
      }}
    >
      {back ? (
        <button
          onClick={() => router.back()}
          aria-label="Retour"
          style={{
            width: 36,
            height: 36,
            borderRadius: 12,
            border: '1px solid var(--c-border)',
            background: 'var(--c-surface)',
            display: 'grid',
            placeItems: 'center',
            color: 'var(--c-primary)',
            cursor: 'pointer',
          }}
        >
          <ChevronLeft size={18} />
        </button>
      ) : (
        <Link
          href="/"
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 8,
            textDecoration: 'none',
            color: 'inherit',
          }}
        >
          <Logo size={28} />
          <div style={{ lineHeight: 1, fontFamily: 'var(--ff-display)' }}>
            <div style={{ fontSize: 13, fontWeight: 600 }}>Nîmes Sud-Ouest</div>
            <div
              style={{
                fontSize: 9.5,
                fontWeight: 600,
                letterSpacing: 0.16,
                textTransform: 'uppercase',
                color: 'var(--c-primary)',
                fontFamily: 'var(--ff-body)',
                marginTop: 1,
              }}
            >
              Espace contributeur
            </div>
          </div>
        </Link>
      )}

      {back && (
        <div style={{ flex: 1, minWidth: 0 }}>
          {title && (
            <div
              style={{
                fontFamily: 'var(--ff-display)',
                fontSize: 17,
                fontWeight: 500,
                lineHeight: 1.1,
                letterSpacing: '-0.01em',
              }}
            >
              {title}
            </div>
          )}
          {subtitle && (
            <div
              style={{
                fontSize: 11,
                color: 'var(--c-text-muted)',
                marginTop: 2,
              }}
            >
              {subtitle}
            </div>
          )}
        </div>
      )}
      {!back && <div style={{ flex: 1 }} />}

      {action || (
        <>
          <Link
            href="/notifications"
            aria-label="Notifications"
            style={{
              width: 36,
              height: 36,
              borderRadius: 12,
              background: 'var(--c-surface)',
              border: '1px solid var(--c-border)',
              display: 'grid',
              placeItems: 'center',
              color: 'var(--c-primary)',
              position: 'relative',
            }}
          >
            <Bell size={17} />
            {badge > 0 && (
              <span
                style={{
                  position: 'absolute',
                  top: 6,
                  right: 7,
                  minWidth: 14,
                  height: 14,
                  padding: '0 3px',
                  borderRadius: 999,
                  background: 'var(--c-or)',
                  color: '#fff',
                  fontSize: 9,
                  fontWeight: 700,
                  display: 'grid',
                  placeItems: 'center',
                  border: '1.5px solid var(--c-surface)',
                }}
              >
                {badge > 9 ? '9+' : badge}
              </span>
            )}
          </Link>
          <Link href="/compte" aria-label="Mon compte" style={{ display: 'block' }}>
            <Avatar name={user.name} size={36} color={user.color} />
          </Link>
        </>
      )}
    </div>
  )
}
