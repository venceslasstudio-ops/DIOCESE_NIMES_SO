'use client'

import {
  AlertDialog,
  AlertDialogBackdrop,
  AlertDialogBody,
  AlertDialogContainer,
  AlertDialogDialog,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogHeading,
} from '@heroui/react'
import * as React from 'react'

/**
 * Confirmation HeroUI réutilisable pour les décisions de modération
 * irréversibles (M3). Contrôlée via `isOpen` / `onOpenChange` : on
 * l'ouvre depuis le bouton métier existant, sans `AlertDialogTrigger`.
 *
 * L'overlay react-aria portale vers `document.body`, hors du `.c-app`
 * racine : on rewrappe le contenu dans `.c-app` pour hériter du thème
 * encre (tokens, classes `.btn`). Boutons natifs `.btn` = cibles 48px.
 */
export function ConfirmDialog({
  open,
  onOpenChange,
  title,
  description,
  confirmLabel,
  cancelLabel = 'Annuler',
  destructive = false,
  busy = false,
  onConfirm,
}: {
  open: boolean
  onOpenChange: (next: boolean) => void
  title: string
  description: React.ReactNode
  confirmLabel: string
  cancelLabel?: string
  /** Bouton de confirmation en `btn-danger` (rouge) pour un rejet/suppression. */
  destructive?: boolean
  /** Action en cours : verrouille les boutons et libelle le confirm. */
  busy?: boolean
  onConfirm: () => void
}) {
  return (
    <AlertDialog isOpen={open} onOpenChange={onOpenChange}>
      <AlertDialogBackdrop>
        <AlertDialogContainer placement="center" size="sm">
          <AlertDialogDialog>
            <div className="c-app">
              <AlertDialogHeader>
                <AlertDialogHeading
                  style={{
                    fontFamily: 'var(--ff-display, inherit)',
                    fontSize: 17,
                    fontWeight: 700,
                    color: 'var(--c-text)',
                    margin: 0,
                  }}
                >
                  {title}
                </AlertDialogHeading>
              </AlertDialogHeader>
              <AlertDialogBody
                style={{
                  fontSize: 13,
                  lineHeight: 1.5,
                  color: 'var(--c-text-muted)',
                  marginTop: 6,
                }}
              >
                {description}
              </AlertDialogBody>
              <AlertDialogFooter style={{ display: 'flex', gap: 8, marginTop: 18 }}>
                <button
                  type="button"
                  className="btn btn-secondary"
                  style={{ flex: 1 }}
                  disabled={busy}
                  onClick={() => {
                    onOpenChange(false)
                  }}
                >
                  {cancelLabel}
                </button>
                <button
                  type="button"
                  className={destructive ? 'btn btn-danger' : 'btn btn-primary'}
                  style={{ flex: 1 }}
                  disabled={busy}
                  onClick={onConfirm}
                >
                  {busy ? 'Patientez…' : confirmLabel}
                </button>
              </AlertDialogFooter>
            </div>
          </AlertDialogDialog>
        </AlertDialogContainer>
      </AlertDialogBackdrop>
    </AlertDialog>
  )
}
