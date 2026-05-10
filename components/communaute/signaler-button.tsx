'use client'

import { useState, useTransition } from 'react'
import { toast } from 'sonner'
import { signalerPetiteAnnonce } from '@/app/actions/signaler-petite-annonce'

export function SignalerButton({ petiteAnnonceId }: { petiteAnnonceId: string }) {
  const [isPending, startTransition] = useTransition()
  const [open, setOpen] = useState(false)
  const [motif, setMotif] = useState('inapproprie')
  const [details, setDetails] = useState('')

  const handleSubmit = () => {
    startTransition(async () => {
      const result = await signalerPetiteAnnonce({
        id: petiteAnnonceId,
        motif: motif as 'inapproprie' | 'spam' | 'hors_sujet' | 'faux_profil' | 'autre',
        details: details || undefined,
      })
      if (result.success) {
        toast.success('Signalement envoyé. Merci pour votre vigilance.')
        setOpen(false)
      } else {
        toast.error(result.error)
      }
    })
  }

  return (
    <div className="relative">
      {!open ? (
        <button
          onClick={() => {
            setOpen(true)
          }}
          className="text-muted-foreground hover:text-destructive inline-flex items-center gap-1.5 text-sm transition-colors"
          aria-haspopup="dialog"
        >
          Signaler cette annonce
        </button>
      ) : (
        <div className="bg-card border-border absolute right-0 z-10 mt-2 w-72 rounded-lg border p-4 shadow-lg">
          <p className="mb-2 text-sm font-medium">Motif du signalement</p>
          <select
            value={motif}
            onChange={(e) => {
              setMotif(e.target.value)
            }}
            className="bg-background border-border mb-2 w-full rounded-md border px-2 py-1.5 text-sm"
          >
            <option value="inapproprie">Contenu inapproprié</option>
            <option value="spam">Spam</option>
            <option value="hors_sujet">Hors-sujet</option>
            <option value="faux_profil">Faux profil</option>
            <option value="autre">Autre</option>
          </select>
          <textarea
            value={details}
            onChange={(e) => {
              setDetails(e.target.value)
            }}
            placeholder="Détails (optionnel)"
            maxLength={500}
            className="bg-background border-border mb-3 w-full rounded-md border px-2 py-1.5 text-sm"
            rows={3}
          />
          <div className="flex justify-end gap-2">
            <button
              onClick={() => {
                setOpen(false)
              }}
              className="text-muted-foreground hover:text-foreground rounded-md px-2 py-1 text-sm transition-colors"
            >
              Annuler
            </button>
            <button
              onClick={handleSubmit}
              disabled={isPending}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90 rounded-md px-3 py-1.5 text-sm font-medium transition-colors disabled:opacity-60"
            >
              {isPending ? 'Envoi...' : 'Signaler'}
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
