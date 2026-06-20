'use client'

import React, { useState } from 'react'
import { AlertTriangle, Trash2, X } from 'lucide-react'

import { DeleteModal } from './delete-modal'

interface DeleteSectionProps {
  initialPending?: boolean
  initialConfirmed?: boolean
  initialDate?: string | null
}

export function DeleteSection({
  initialPending = false,
  initialConfirmed = false,
  initialDate = null,
}: DeleteSectionProps) {
  const [modalOpen, setModalOpen] = useState(false)
  const [pending, setPending] = useState(initialPending)
  const [pendingDate, setPendingDate] = useState<string | null>(initialDate)
  const [confirmed, setConfirmed] = useState(initialConfirmed)

  const handleRequest = async (values: {
    reason?: string
    feedback?: string
    confirmEmail: string
  }) => {
    const res = await fetch('/api/account/delete/request', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(values),
    })
    const data = (await res.json()) as { pendingDeletionAt?: string; error?: string }
    if (res.ok && data.pendingDeletionAt) {
      setPending(true)
      setPendingDate(data.pendingDeletionAt)
      setModalOpen(false)
    } else {
      alert(data.error ?? 'Erreur')
    }
  }

  const handleCancel = async () => {
    const res = await fetch('/api/account/delete/cancel', { method: 'POST' })
    if (res.ok) {
      setPending(false)
      setConfirmed(false)
      setPendingDate(null)
    } else {
      alert("Erreur lors de l'annulation")
    }
  }

  return (
    <section aria-labelledby="delete-heading">
      <h2
        id="delete-heading"
        className="mb-4 text-xl font-semibold text-[var(--color-text-primary)]"
      >
        Supprimer mon compte
      </h2>

      {!pending ? (
        <div className="rounded-xl border border-red-200 bg-red-50 p-6 dark:border-red-900/40 dark:bg-red-900/10">
          <p className="mb-4 text-sm text-red-800 dark:text-red-300">
            Cette action déclenche une suppression avec un délai de grâce de 30 jours. Vos
            contributions communautaires resteront anonymisées.
          </p>
          <button
            onClick={() => {
              setModalOpen(true)
            }}
            className="inline-flex items-center gap-2 rounded-lg bg-red-600 px-4 py-2 text-sm font-medium text-white transition hover:bg-red-700"
          >
            <Trash2 size={16} aria-hidden="true" />
            Demander la suppression
          </button>
        </div>
      ) : null}

      {pending && !confirmed ? (
        <div
          role="alert"
          className="rounded-xl border border-amber-200 bg-amber-50 p-6 dark:border-amber-900/40 dark:bg-amber-900/10"
        >
          <div className="mb-3 flex items-center gap-2 text-amber-800 dark:text-amber-300">
            <AlertTriangle size={20} aria-hidden="true" />
            <p className="font-medium">Demande en attente de confirmation</p>
          </div>
          <p className="mb-4 text-sm text-amber-700 dark:text-amber-400">
            Vérifiez vos emails. Sans confirmation, la demande expire dans 24h.
          </p>
          <button
            onClick={() => {
              void handleCancel()
            }}
            className="inline-flex items-center gap-2 rounded-lg border border-amber-300 px-4 py-2 text-sm font-medium text-amber-800 transition hover:bg-amber-100 dark:border-amber-700 dark:text-amber-300 dark:hover:bg-amber-900/20"
          >
            <X size={16} aria-hidden="true" />
            Annuler la demande
          </button>
        </div>
      ) : null}

      {pending && confirmed && pendingDate ? (
        <div
          role="alert"
          className="rounded-xl border border-red-200 bg-red-50 p-6 dark:border-red-900/40 dark:bg-red-900/10"
        >
          <div className="mb-3 flex items-center gap-2 text-red-800 dark:text-red-300">
            <AlertTriangle size={20} aria-hidden="true" />
            <p className="font-medium">Suppression confirmée</p>
          </div>
          <p className="mb-4 text-sm text-red-700 dark:text-red-400">
            Votre compte sera supprimé le{' '}
            <strong>{new Date(pendingDate).toLocaleDateString('fr-FR')}</strong>. Vous pouvez
            annuler à tout moment.
          </p>
          <button
            onClick={() => {
              void handleCancel()
            }}
            className="inline-flex items-center gap-2 rounded-lg border border-red-300 px-4 py-2 text-sm font-medium text-red-800 transition hover:bg-red-100 dark:border-red-700 dark:text-red-300 dark:hover:bg-red-900/20"
          >
            <X size={16} aria-hidden="true" />
            Annuler la suppression
          </button>
        </div>
      ) : null}

      <DeleteModal
        open={modalOpen}
        onClose={() => {
          setModalOpen(false)
        }}
        onConfirm={(values) => {
          void handleRequest(values)
        }}
      />
    </section>
  )
}
