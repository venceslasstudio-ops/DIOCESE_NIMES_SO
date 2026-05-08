'use client'

import { useState } from 'react'
import { Loader2 } from 'lucide-react'
import { toast } from 'sonner'

import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'

// We need a simple Select since shadcn select might not be fully setup or we can just use native for simplicity
// But let's check if we have shadcn select
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'

interface SignalementModalProps {
  isOpen: boolean
  onClose: () => void
  targetId: string
  type: 'commentaire' | 'annonce'
}

export function SignalementModal({ isOpen, onClose, targetId, type }: SignalementModalProps) {
  const [motif, setMotif] = useState<string>('')
  const [details, setDetails] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const handleSubmit = async (e: React.SyntheticEvent) => {
    e.preventDefault()
    if (!motif) {
      setError('Veuillez sélectionner un motif.')
      return
    }

    setIsSubmitting(true)
    setError(null)

    try {
      const res = await fetch('/api/moderation/signaler', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          type,
          targetId,
          motif,
          details: details.trim() || undefined,
        }),
      })

      // eslint-disable-next-line @typescript-eslint/no-unsafe-assignment
      const data: { message?: string } = await res.json()

      if (!res.ok) {
        throw new Error(data.message ?? 'Une erreur est survenue.')
      }

      toast.success('Signalement envoyé. Merci pour votre vigilance.')
      setMotif('')
      setDetails('')
      onClose()
    } catch (err: unknown) {
      setError(
        (err instanceof Error ? err.message : null) ??
          'Une erreur est survenue lors du signalement.',
      )
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <Dialog
      open={isOpen}
      onOpenChange={(open) => {
        if (!open) onClose()
      }}
    >
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader>
          <DialogTitle>Signaler ce contenu</DialogTitle>
        </DialogHeader>

        <form
          onSubmit={(e) => {
            void handleSubmit(e)
          }}
          className="space-y-4 pt-4"
        >
          <div className="space-y-2">
            <label htmlFor="motif" className="text-sm font-medium">
              Motif du signalement *
            </label>
            <Select value={motif} onValueChange={setMotif} required>
              <SelectTrigger id="motif">
                <SelectValue placeholder="Sélectionnez un motif" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="inapproprie">Inapproprié</SelectItem>
                <SelectItem value="spam">Spam</SelectItem>
                <SelectItem value="hors_sujet">Hors-sujet</SelectItem>
                <SelectItem value="faux_profil">Faux profil</SelectItem>
                <SelectItem value="autre">Autre</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <div className="flex justify-between">
              <label htmlFor="details" className="text-sm font-medium">
                Détails (optionnel)
              </label>
              <span className="text-muted-foreground text-xs">{details.length}/500</span>
            </div>
            <Textarea
              id="details"
              placeholder="Veuillez préciser pourquoi vous signalez ce contenu..."
              value={details}
              onChange={(e) => {
                setDetails(e.target.value)
              }}
              maxLength={500}
              className="h-24 resize-none"
            />
          </div>

          {error ? <p className="text-destructive text-sm font-medium">{error}</p> : null}

          <div className="flex justify-end pt-2">
            <Button
              type="button"
              variant="outline"
              onClick={onClose}
              className="mr-2"
              disabled={isSubmitting}
            >
              Annuler
            </Button>
            <Button type="submit" disabled={isSubmitting || !motif}>
              {isSubmitting ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Envoi...
                </>
              ) : (
                'Envoyer le signalement'
              )}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  )
}
