'use client'

import { Toast } from '@heroui/react'

/**
 * Région de toasts globale de l'espace contributeur (M21).
 * Montée une seule fois dans app/(contributeur)/layout.tsx ; partout
 * ailleurs on appelle la fonction module `toast` de @heroui/react :
 *   toast.success('Annonce publiée')
 *   toast.promise(action(), { loading: '…', success: '…', error: '…' })
 * Le wrapper .c-app garantit que les toasts héritent du thème encre
 * (la région ne portale pas hors de son point de montage).
 */
export function CToaster() {
  return (
    <div className="c-app" style={{ background: 'transparent' }}>
      <Toast.Provider placement="top" maxVisibleToasts={3} width="min(420px, calc(100vw - 28px))" />
    </div>
  )
}
