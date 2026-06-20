'use client'

import { toast } from '@heroui/react'
import { useRouter } from 'next/navigation'
import * as React from 'react'

import { ConfirmDialog } from '@/components/contributeur/confirm-dialog'
import { I } from '@/components/contributeur/icons'

/**
 * Barre de décision accepter/refuser. Réutilise les routes existantes
 * POST /api/admin/verification/[id]/accept et /reject (motif requis).
 *
 * Le refus d'un compte est irréversible côté demandeur (il devra renvoyer
 * une demande) : on confirme via AlertDialog (M3) après saisie du motif.
 * Feedback unifié par toasts HeroUI (succès / erreur / déjà traité).
 */
export function DecisionBar({ requestId, backHref }: { requestId: number; backHref: string }) {
  const router = useRouter()
  const [mode, setMode] = React.useState<'idle' | 'refusing'>('idle')
  const [motif, setMotif] = React.useState('')
  const [pending, setPending] = React.useState<null | 'accept' | 'reject'>(null)
  const [confirmRejectOpen, setConfirmRejectOpen] = React.useState(false)

  const call = async (action: 'accept' | 'reject') => {
    setPending(action)
    try {
      const res = await fetch(`/api/admin/verification/${requestId}/${action}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: action === 'reject' ? JSON.stringify({ motifRefus: motif }) : JSON.stringify({}),
      })
      const data = (await res.json().catch(() => ({}))) as { error?: string }
      if (res.status === 409) {
        setConfirmRejectOpen(false)
        setPending(null)
        toast.warning('Cette demande a déjà été traitée')
        router.refresh()
        return
      }
      if (!res.ok) {
        setConfirmRejectOpen(false)
        setPending(null)
        toast.danger(data.error ?? 'La décision n’a pas pu être enregistrée. Réessayez.')
        return
      }
      setConfirmRejectOpen(false)
      toast.success(action === 'accept' ? 'Compte vérifié' : 'Demande refusée')
      router.push(backHref)
      router.refresh()
    } catch {
      setConfirmRejectOpen(false)
      setPending(null)
      toast.danger('Connexion impossible. Vérifiez votre réseau et réessayez.')
    }
  }

  return (
    <div className="c-sticky-bar" style={{ flexDirection: 'column', alignItems: 'stretch' }}>
      {mode === 'refusing' ? (
        <div style={{ marginBottom: 8 }}>
          <label
            htmlFor="motif-refus"
            style={{
              display: 'block',
              fontSize: 11.5,
              fontWeight: 600,
              marginBottom: 6,
              color: 'var(--c-text)',
            }}
          >
            Motif du refus
            <span style={{ fontWeight: 400, color: 'var(--c-text-muted)', marginLeft: 6 }}>
              Transmis au demandeur
            </span>
          </label>
          <textarea
            id="motif-refus"
            className="textarea"
            value={motif}
            maxLength={500}
            onChange={(e) => {
              setMotif(e.target.value)
            }}
            placeholder="Ex : nous n'avons pas pu confirmer votre présence dans la paroisse indiquée. Vous pouvez renvoyer une demande."
            style={{ minHeight: 70, background: 'var(--c-surface)' }}
          />
        </div>
      ) : null}

      <div style={{ display: 'flex', gap: 8 }}>
        {mode === 'idle' ? (
          <>
            <button
              type="button"
              className="btn btn-secondary"
              style={{ padding: '0 16px', color: 'var(--c-warning)' }}
              disabled={pending !== null}
              onClick={() => {
                setMode('refusing')
              }}
            >
              Refuser
            </button>
            <button
              type="button"
              className="btn btn-primary"
              style={{ flex: 1 }}
              disabled={pending !== null}
              onClick={() => void call('accept')}
            >
              <I.verified size={15} />
              {pending === 'accept' ? 'Vérification…' : 'Vérifier le compte'}
            </button>
          </>
        ) : (
          <>
            <button
              type="button"
              className="btn btn-ghost"
              style={{ padding: '0 16px' }}
              disabled={pending !== null}
              onClick={() => {
                setMode('idle')
              }}
            >
              Annuler
            </button>
            <button
              type="button"
              className="btn btn-danger"
              style={{ flex: 1 }}
              disabled={pending !== null || motif.trim().length === 0}
              onClick={() => {
                setConfirmRejectOpen(true)
              }}
            >
              {pending === 'reject' ? 'Envoi…' : 'Confirmer le refus'}
            </button>
          </>
        )}
      </div>

      <ConfirmDialog
        open={confirmRejectOpen}
        onOpenChange={(next) => {
          if (pending === null) setConfirmRejectOpen(next)
        }}
        title="Confirmer le refus du compte"
        description="La demande de vérification sera refusée et le motif saisi sera transmis au demandeur. Il devra soumettre une nouvelle demande pour être vérifié."
        confirmLabel="Refuser le compte"
        destructive
        busy={pending === 'reject'}
        onConfirm={() => void call('reject')}
      />
    </div>
  )
}
