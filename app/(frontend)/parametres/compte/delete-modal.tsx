'use client'

import React, { useState } from 'react'
import { X } from 'lucide-react'

interface DeleteModalProps {
  open: boolean
  onClose: () => void
  onConfirm: (values: { reason?: string; feedback?: string; confirmEmail: string }) => void
}

export function DeleteModal({ open, onClose, onConfirm }: DeleteModalProps) {
  const [step, setStep] = useState(1)
  const [reason, setReason] = useState('')
  const [feedback, setFeedback] = useState('')
  const [confirmEmail, setConfirmEmail] = useState('')

  if (!open) return null

  const reset = () => {
    setStep(1)
    setReason('')
    setFeedback('')
    setConfirmEmail('')
  }

  const close = () => {
    reset()
    onClose()
  }

  const submit = () => {
    onConfirm({ reason: reason || undefined, feedback: feedback || undefined, confirmEmail })
    reset()
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="delete-modal-title"
    >
      <div className="w-full max-w-lg rounded-xl bg-white p-6 shadow-xl dark:bg-[var(--color-surface)]">
        <div className="mb-4 flex items-center justify-between">
          <h3
            id="delete-modal-title"
            className="text-lg font-semibold text-[var(--color-text-primary)]"
          >
            Suppression du compte · Étape {step}/3
          </h3>
          <button
            onClick={close}
            className="text-[var(--color-text-primary)]/50 hover:text-[var(--color-text-primary)]"
            aria-label="Fermer"
          >
            <X size={20} />
          </button>
        </div>

        {step === 1 ? (
          <div className="space-y-4">
            <p className="text-sm text-[var(--color-text-primary)]/80">
              Vous êtes sur le point de demander la suppression de votre compte. Voici ce qui va se
              passer :
            </p>
            <ul className="list-disc space-y-2 pl-5 text-sm text-[var(--color-text-primary)]/80">
              <li>Vos données personnelles seront supprimées définitivement après 30 jours.</li>
              <li>Vos contributions (annonces, commentaires) resteront anonymisées.</li>
              <li>Vous pouvez annuler à tout moment durant les 30 jours.</li>
            </ul>
            <button
              onClick={() => {
                setStep(2)
              }}
              className="w-full rounded-lg bg-red-600 px-4 py-2 text-sm font-medium text-white transition hover:bg-red-700"
            >
              Continuer
            </button>
          </div>
        ) : null}

        {step === 2 ? (
          <div className="space-y-4">
            <label
              htmlFor="delete-reason"
              className="block text-sm font-medium text-[var(--color-text-primary)]"
            >
              Raison (optionnel)
            </label>
            <select
              id="delete-reason"
              value={reason}
              onChange={(e) => {
                setReason(e.target.value)
              }}
              className="w-full rounded-lg border border-[var(--color-border)] bg-transparent px-3 py-2 text-sm"
            >
              <option value="">Choisir…</option>
              <option value="unused">{"Je n'utilise plus l'application"}</option>
              <option value="privacy">Préoccupations de confidentialité</option>
              <option value="duplicate">Compte en double</option>
              <option value="autre">Autre</option>
            </select>
            <textarea
              value={feedback}
              onChange={(e) => {
                setFeedback(e.target.value)
              }}
              placeholder="Commentaire libre (optionnel, 500 caractères max)"
              maxLength={500}
              rows={3}
              className="w-full rounded-lg border border-[var(--color-border)] bg-transparent px-3 py-2 text-sm"
            />
            <div className="flex gap-3">
              <button
                onClick={() => {
                  setStep(1)
                }}
                className="flex-1 rounded-lg border border-[var(--color-border)] px-4 py-2 text-sm font-medium text-[var(--color-text-primary)] transition hover:bg-[var(--color-surface-hover)]"
              >
                Retour
              </button>
              <button
                onClick={() => {
                  setStep(3)
                }}
                className="flex-1 rounded-lg bg-red-600 px-4 py-2 text-sm font-medium text-white transition hover:bg-red-700"
              >
                Continuer
              </button>
            </div>
          </div>
        ) : null}

        {step === 3 ? (
          <div className="space-y-4">
            <p className="text-sm text-[var(--color-text-primary)]/80">
              Saisissez votre email pour confirmer :
            </p>
            <input
              type="email"
              value={confirmEmail}
              onChange={(e) => {
                setConfirmEmail(e.target.value)
              }}
              placeholder="vous@exemple.fr"
              className="w-full rounded-lg border border-[var(--color-border)] bg-transparent px-3 py-2 text-sm"
            />
            <div className="flex gap-3">
              <button
                onClick={() => {
                  setStep(2)
                }}
                className="flex-1 rounded-lg border border-[var(--color-border)] px-4 py-2 text-sm font-medium text-[var(--color-text-primary)] transition hover:bg-[var(--color-surface-hover)]"
              >
                Retour
              </button>
              <button
                onClick={submit}
                disabled={!confirmEmail.includes('@')}
                className="flex-1 rounded-lg bg-red-600 px-4 py-2 text-sm font-medium text-white transition hover:bg-red-700 disabled:opacity-50"
              >
                Confirmer la demande
              </button>
            </div>
          </div>
        ) : null}
      </div>
    </div>
  )
}
