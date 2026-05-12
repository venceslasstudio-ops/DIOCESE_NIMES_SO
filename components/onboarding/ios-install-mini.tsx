'use client'

import { useEffect, useState } from 'react'

import { detectPlatform } from '@/lib/push/platform-detection'

export function IosInstallMini() {
  const [isIos, setIsIos] = useState(false)

  useEffect(() => {
    const platform = detectPlatform()
    setIsIos(platform?.isIos ?? false)
  }, [])

  if (!isIos) {
    return (
      <div className="rounded-xl border border-[var(--color-border)]/40 bg-[var(--color-border)]/5 p-4 text-sm text-[var(--color-text-primary)]/70">
        Pour recevoir les notifications, ajoute l&apos;app à ton écran d&apos;accueil depuis ton
        navigateur.
      </div>
    )
  }

  return (
    <div className="rounded-xl border border-[var(--color-border)]/40 bg-[var(--color-border)]/5 p-4">
      <p className="text-sm text-[var(--color-text-primary)]/80">
        Pour recevoir les notifications, ajoute l&apos;app à ton écran d&apos;accueil :
      </p>
      <ol className="mt-2 list-decimal space-y-1 pl-5 text-sm text-[var(--color-text-primary)]/70">
        <li>
          Appuie sur le bouton{' '}
          <strong className="text-[var(--color-text-primary)]">Partager</strong> ⤴ dans la barre de
          Safari
        </li>
        <li>
          Sélectionne{' '}
          <strong className="text-[var(--color-text-primary)]">
            Sur l&apos;écran d&apos;accueil
          </strong>
        </li>
        <li>
          Confirme avec <strong className="text-[var(--color-text-primary)]">Ajouter</strong>
        </li>
      </ol>
    </div>
  )
}
