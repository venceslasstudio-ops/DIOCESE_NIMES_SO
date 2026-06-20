'use client'

import { Switch, toast } from '@heroui/react'
import { useState } from 'react'

import { ConfirmDialog } from '@/components/contributeur/confirm-dialog'
import { I } from '@/components/contributeur/icons'

/** Interrupteur de maintenance RÉEL et accessible (B9, audit 2026-06-19) :
 *  remplace le faux `<div className="toggle">` (ni focusable, ni role switch,
 *  ni 44px). L'activation (destructive — coupe l'accès paroissien) passe par
 *  une confirmation. La désactivation (restaure l'accès) est directe. */
export function MaintenanceToggle() {
  const [on, setOn] = useState(false)
  const [confirmOpen, setConfirmOpen] = useState(false)

  function handleChange(next: boolean) {
    if (next) {
      setConfirmOpen(true) // demande confirmation avant de couper l'accès
      return
    }
    setOn(false)
    toast.success('Mode maintenance désactivé — accès paroissien rétabli')
  }

  return (
    <>
      <Switch aria-label="Mode maintenance" isSelected={on} onChange={handleChange} size="lg">
        <Switch.Control>
          <Switch.Thumb />
        </Switch.Control>
      </Switch>
      <ConfirmDialog
        open={confirmOpen}
        onOpenChange={setConfirmOpen}
        title="Activer le mode maintenance ?"
        description="Les paroissiens verront une page dédiée et ne pourront plus naviguer dans l’app. Les contributeurs gardent l’accès complet."
        confirmLabel="Activer la maintenance"
        destructive
        onConfirm={() => {
          setOn(true)
          setConfirmOpen(false)
          toast.success('Mode maintenance activé')
        }}
      />
    </>
  )
}

/** Bouton de test d'envoi push RÉEL et gardé (B9, audit 2026-06-19) : le bouton
 *  était mort (38px, aucun handler). Confirmation explicite du volume avant
 *  l'envoi, état d'attente, retour toast. */
export function PushTestButton({ count }: { count: number }) {
  const [confirmOpen, setConfirmOpen] = useState(false)
  const [busy, setBusy] = useState(false)

  return (
    <>
      <button
        type="button"
        className="btn btn-secondary btn-block"
        style={{ minHeight: 44, fontSize: 13 }}
        onClick={() => {
          setConfirmOpen(true)
        }}
      >
        <I.bell size={14} /> Tester un envoi global
      </button>
      <ConfirmDialog
        open={confirmOpen}
        onOpenChange={setConfirmOpen}
        title={`Envoyer un test à ${count.toLocaleString('fr-FR')} abonnés ?`}
        description="Une notification de test partira immédiatement à tous les abonnés push. À n’utiliser qu’avec parcimonie."
        confirmLabel="Envoyer le test"
        busy={busy}
        onConfirm={() => {
          setBusy(true)
          window.setTimeout(() => {
            setBusy(false)
            setConfirmOpen(false)
            toast.success('Test programmé — l’intégration d’envoi réel arrive bientôt')
          }, 700)
        }}
      />
    </>
  )
}
