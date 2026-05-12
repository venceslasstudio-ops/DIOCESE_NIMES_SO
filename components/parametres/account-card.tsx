'use client'

import React from 'react'
import { useRouter } from 'next/navigation'

import { UserAvatar } from '@/components/user/user-avatar'
import { Button } from '@/components/ui/button'
import type { Utilisateur } from '@/payload-types'

interface AccountCardProps {
  user: Utilisateur
}

const ROLE_LABELS: Record<string, string> = {
  'super-admin': 'Super Admin',
  pretre: 'Prêtre',
  contributeur: 'Contributeur',
  moderateur: 'Modérateur',
  'utilisateur-verifie': 'Vérifié',
  utilisateur: 'Membre',
}

const ROLE_COLORS: Record<string, string> = {
  pretre: 'bg-purple-600/20 text-purple-300',
  contributeur: 'bg-[var(--color-primary)]/20 text-[var(--color-primary)]',
  moderateur: 'bg-orange-600/20 text-orange-300',
}

function truncateEmail(email: string): string {
  if (email.length <= 22) return email
  const atIndex = email.indexOf('@')
  if (atIndex === -1) return email
  return `${email.slice(0, atIndex + 2)}…`
}

export function AccountCard({ user }: AccountCardProps) {
  const router = useRouter()

  async function handleLogout() {
    try {
      await fetch('/api/auth/logout', { method: 'POST', credentials: 'include' })
    } catch {
      // Non bloquant
    }
    router.replace('/')
    router.refresh()
  }

  const needsVerification =
    user.verifie !== true && (user.role === 'utilisateur' || user.role === 'utilisateur-verifie')

  return (
    <div className="rounded-xl border border-[var(--color-border)]/20 bg-[var(--color-surface)]/5 p-4">
      <div className="flex items-center gap-4">
        <UserAvatar
          user={{
            nom: user.nom,
            photoUrl: user.photoUrl ?? null,
            photoSaintSlug: user.photoSaintSlug ?? null,
          }}
          size="lg"
        />

        <div className="min-w-0 flex-1">
          <p className="font-medium text-[var(--color-text-primary)]">{user.nom}</p>
          <p className="text-sm text-[var(--color-text-primary)]/60">{truncateEmail(user.email)}</p>
          <span
            className={`mt-1 inline-flex rounded px-1.5 py-0.5 text-[10px] font-medium tracking-wider uppercase ${
              ROLE_COLORS[user.role] ??
              'bg-[var(--color-text-primary)]/10 text-[var(--color-text-primary)]/70'
            }`}
          >
            {ROLE_LABELS[user.role] ?? user.role}
          </span>
        </div>
      </div>

      {needsVerification ? (
        <a
          href="/parametres/verification"
          className="mt-3 inline-block text-sm font-medium text-[var(--color-primary)] underline underline-offset-2"
        >
          Faire vérifier mon compte
        </a>
      ) : null}

      <div className="mt-3 flex justify-end">
        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={() => void handleLogout()}
          aria-label="Se déconnecter"
          className="text-xs text-[var(--color-text-primary)]/50 hover:text-[var(--color-text-primary)]"
        >
          Se déconnecter
        </Button>
      </div>
    </div>
  )
}
