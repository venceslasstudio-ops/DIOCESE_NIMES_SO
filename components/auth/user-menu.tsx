'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'

import { Button } from '@/components/ui/button'
import { UserAvatar } from '@/components/user/user-avatar'

interface UserMenuProps {
  nom: string
  email: string
  photoUrl?: string | null
}

export function UserMenu({ nom, email, photoUrl }: UserMenuProps) {
  const router = useRouter()
  const [loading, setLoading] = useState(false)

  async function handleLogout() {
    setLoading(true)
    try {
      await fetch('/api/auth/logout', { method: 'POST' })
    } catch {
      // Non bloquant — on redirige quand même pour vider l'état client.
    } finally {
      setLoading(false)
    }
    router.replace('/')
    router.refresh()
  }

  return (
    <div className="flex items-center gap-4 rounded-xl border border-[var(--color-border)]/40 p-4">
      <UserAvatar user={{ nom, photoUrl: photoUrl ?? null }} size="md" />

      <div className="min-w-0 flex-1">
        <p className="truncate font-medium text-[var(--color-text-primary)]">{nom}</p>
        <p className="truncate text-sm text-[var(--color-text-primary)]/60">{email}</p>
      </div>

      <Button
        type="button"
        variant="ghost"
        size="sm"
        onClick={() => {
          void handleLogout()
        }}
        disabled={loading}
        aria-label="Se déconnecter"
        className="shrink-0 text-[var(--color-text-primary)]/60 hover:text-[var(--color-text-primary)]"
      >
        {loading ? '…' : 'Se déconnecter'}
      </Button>
    </div>
  )
}
