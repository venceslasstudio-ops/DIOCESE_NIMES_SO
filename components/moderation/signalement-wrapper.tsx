'use client'

import { useState, useEffect } from 'react'
import { Flag } from 'lucide-react'
import { createBrowserClient } from '@/lib/supabase/client'
import { SignalementModal } from './signalement-modal'
import { Button } from '@/components/ui/button'

interface Props {
  targetId: string
  targetType: 'annonce' | 'commentaire'
  auteurId?: string | number | null
}

export function SignalementWrapper({ targetId, targetType, auteurId }: Props) {
  const [currentUserId, setCurrentUserId] = useState<string | null>(null)
  const [isOpen, setIsOpen] = useState(false)

  useEffect(() => {
    const supabase = createBrowserClient()
    void supabase.auth.getUser().then(({ data }) => {
      if (data.user) setCurrentUserId(data.user.id)
    })
  }, [])

  // Ne pas afficher si non connecté ou si l'utilisateur est l'auteur
  if (!currentUserId || currentUserId === String(auteurId)) {
    return <div></div> // empty div to keep layout if using justify-between
  }

  return (
    <>
      <Button
        variant="ghost"
        size="sm"
        className="text-muted-foreground hover:text-destructive gap-2 transition-colors"
        onClick={() => {
          setIsOpen(true)
        }}
      >
        <Flag className="h-4 w-4" />
        <span className="text-xs">Signaler</span>
      </Button>

      <SignalementModal
        isOpen={isOpen}
        onClose={() => {
          setIsOpen(false)
        }}
        targetId={targetId}
        type={targetType}
      />
    </>
  )
}
