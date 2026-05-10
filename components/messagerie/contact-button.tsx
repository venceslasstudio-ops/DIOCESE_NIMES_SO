'use client'

import { useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { creerOuOuvrirConversation } from '@/app/actions/creer-ou-ouvrir-conversation'

export function ContactButton({ petiteAnnonceId }: { petiteAnnonceId: string }) {
  const router = useRouter()
  const [isPending, startTransition] = useTransition()
  const [error, setError] = useState<string | null>(null)

  const handleClick = () => {
    setError(null)
    startTransition(async () => {
      const result = await creerOuOuvrirConversation({ petiteAnnonceId })
      if (result.success) {
        router.push(`/messagerie/${result.conversationId}`)
      } else {
        setError(result.error)
      }
    })
  }

  return (
    <div>
      <button
        onClick={handleClick}
        disabled={isPending}
        className="bg-primary text-primary-foreground focus-visible:outline-primary hover:bg-primary/90 inline-flex items-center gap-2 rounded-lg px-5 py-2.5 text-sm font-semibold shadow transition-colors disabled:opacity-60"
      >
        {isPending ? 'Ouverture...' : 'Contacter le paroissien'}
      </button>
      {error ? <p className="text-destructive mt-2 text-xs">{error}</p> : null}
    </div>
  )
}
