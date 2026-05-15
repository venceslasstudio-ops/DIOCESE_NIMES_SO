'use client'

import { useEffect, useState, useTransition } from 'react'
import { toast } from 'sonner'
import { formatDistanceToNow } from 'date-fns'
import { fr } from 'date-fns/locale'
import { Button } from '@/components/ui/button'
import {
  AlertDialog,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogCancel,
  AlertDialogAction,
} from '@/components/ui/alert-dialog'
import { editComment, softDeleteComment } from '@/app/actions/commentaires'
import { trackEvent } from '@/lib/analytics/plausible'
import type { CommentWithAuthor } from '@/lib/comments/types'
import { SignalementModal } from '@/components/moderation/signalement-modal'

interface Props {
  comment: CommentWithAuthor
  currentUserId: string | null
}

function isWithin5Min(createdAt: string, now: number): boolean {
  return now - new Date(createdAt).getTime() < 5 * 60 * 1000
}

// Avatar initiales canvas-style
function CommentAvatar({ name }: { name: string }) {
  const init = name
    .split(' ')
    .map((w) => w[0])
    .slice(0, 2)
    .join('')
    .toUpperCase()
  const palette = [
    'var(--p-bethleem)',
    'var(--p-nde)',
    'var(--p-caissargues)',
    'var(--p-stpierre)',
    'var(--p-stcesaire)',
    'var(--c-tertiary)',
  ]
  const hash = name.split('').reduce((a, c) => a + c.charCodeAt(0), 0)
  const bg = palette[hash % palette.length] ?? 'var(--c-secondary)'
  return (
    <div
      aria-hidden="true"
      style={{
        width: 32,
        height: 32,
        borderRadius: '50%',
        background: bg,
        color: '#fff',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        fontSize: 12,
        fontWeight: 600,
        letterSpacing: 0.4,
        flexShrink: 0,
      }}
    >
      {init}
    </div>
  )
}

export function CommentItem({ comment, currentUserId }: Props) {
  const [now, setNow] = useState(() => Date.now())
  const [editing, setEditing] = useState(false)
  const [editText, setEditText] = useState(comment.contenu)
  const [showDeleteDialog, setShowDeleteDialog] = useState(false)
  const [isReportModalOpen, setIsReportModalOpen] = useState(false)
  const [isPending, startTransition] = useTransition()

  // Re-evaluate 5-min window every 10 s so the Modifier button auto-hides
  useEffect(() => {
    const id = setInterval(() => {
      setNow(Date.now())
    }, 10_000)
    return () => {
      clearInterval(id)
    }
  }, [])

  const isOwnComment = currentUserId !== null && currentUserId === comment.user_id
  const editable = isOwnComment && isWithin5Min(comment.created_at, now)
  const isDeleted = comment.deleted_at !== null

  const handleEditSave = () => {
    startTransition(async () => {
      const result = await editComment({ commentId: comment.id, contenu: editText })
      if (result.ok) {
        setEditing(false)
        trackEvent('Comment Edited', { within5min: true })
        toast.success('Commentaire modifie.')
      } else {
        toast.error(result.error)
      }
    })
  }

  const handleDelete = () => {
    startTransition(async () => {
      const result = await softDeleteComment({ commentId: comment.id })
      if (result.ok) {
        setShowDeleteDialog(false)
        trackEvent('Comment Deleted', { byAuteur: true })
        toast.success('Commentaire supprime.')
      } else {
        toast.error(result.error)
        setShowDeleteDialog(false)
      }
    })
  }

  const relativeDate = formatDistanceToNow(new Date(comment.created_at), {
    addSuffix: true,
    locale: fr,
  })

  const authorName = comment.author_nom ?? 'Utilisateur'

  return (
    <li
      style={{
        display: 'flex',
        gap: 10,
        marginBottom: 12,
      }}
    >
      {/* Avatar canvas-style 32px */}
      <CommentAvatar name={authorName} />

      {/* Bulle neutral-100 r-3 */}
      <div
        style={{
          flex: 1,
          background: 'var(--c-neutral-100)',
          borderRadius: 'var(--r-3)',
          padding: '10px 12px',
          minWidth: 0,
        }}
      >
        {/* Nom 12/600 + temps 11/text-faint */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' }}>
          <span style={{ fontSize: 12, fontWeight: 600, color: 'var(--c-text)' }}>
            {authorName}
          </span>
          <time
            dateTime={comment.created_at}
            style={{ fontSize: 11, color: 'var(--c-text-faint)', marginLeft: 8, flexShrink: 0 }}
          >
            {relativeDate}
          </time>
        </div>

        {/* Contenu 13.5 */}
        {isDeleted ? (
          <p
            style={{
              marginTop: 4,
              fontSize: 13,
              color: 'var(--c-text-muted)',
              fontStyle: 'italic',
            }}
          >
            [Commentaire supprim&eacute;]
          </p>
        ) : editing ? (
          <div style={{ marginTop: 6 }}>
            <label className="sr-only" htmlFor={`edit-${comment.id}`}>
              Modifier votre commentaire
            </label>
            <textarea
              id={`edit-${comment.id}`}
              value={editText}
              onChange={(e) => {
                setEditText(e.target.value)
              }}
              maxLength={500}
              rows={3}
              className="border-input bg-background focus-visible:ring-ring w-full resize-none rounded-lg border px-3 py-2 text-sm focus-visible:ring-2 focus-visible:outline-none"
              style={{ fieldSizing: 'content' }}
              onInput={(e) => {
                const ta = e.currentTarget
                ta.style.height = 'auto'
                ta.style.height = `${String(ta.scrollHeight)}px`
              }}
            />
            <div style={{ marginTop: 4, display: 'flex', alignItems: 'center', gap: 8 }}>
              <span style={{ fontSize: 11, color: 'var(--c-text-muted)' }}>
                {editText.length}/500
              </span>
              <div style={{ marginLeft: 'auto', display: 'flex', gap: 8 }}>
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => {
                    setEditing(false)
                    setEditText(comment.contenu)
                  }}
                  disabled={isPending}
                >
                  Annuler
                </Button>
                <Button
                  size="sm"
                  onClick={handleEditSave}
                  disabled={isPending || editText.trim().length === 0 || editText.length > 500}
                >
                  {isPending ? 'Envoi...' : 'Valider'}
                </Button>
              </div>
            </div>
          </div>
        ) : (
          <p
            style={{
              marginTop: 4,
              fontSize: 13.5,
              wordBreak: 'break-word',
              color: 'var(--c-text)',
            }}
          >
            {comment.contenu}
          </p>
        )}

        {/* Boutons d'action */}
        {!isDeleted && !editing ? (
          <div style={{ marginTop: 4, display: 'flex', gap: 12 }}>
            {editable ? (
              <button
                type="button"
                onClick={() => {
                  setEditing(true)
                }}
                style={{
                  fontSize: 11,
                  color: 'var(--c-text-muted)',
                  background: 'none',
                  border: 'none',
                  cursor: 'pointer',
                  padding: 0,
                }}
                aria-label={`Modifier le commentaire de ${authorName}`}
              >
                Modifier
              </button>
            ) : null}
            {isOwnComment ? (
              <button
                type="button"
                onClick={() => {
                  setShowDeleteDialog(true)
                }}
                style={{
                  fontSize: 11,
                  color: 'var(--c-text-muted)',
                  background: 'none',
                  border: 'none',
                  cursor: 'pointer',
                  padding: 0,
                }}
                aria-label={`Supprimer le commentaire de ${authorName}`}
              >
                Supprimer
              </button>
            ) : null}
            {currentUserId !== null && !isOwnComment ? (
              <>
                <button
                  type="button"
                  onClick={() => {
                    setIsReportModalOpen(true)
                  }}
                  style={{
                    fontSize: 11,
                    color: 'var(--c-text-muted)',
                    background: 'none',
                    border: 'none',
                    cursor: 'pointer',
                    padding: 0,
                  }}
                  aria-label="Signaler ce commentaire"
                >
                  Signaler
                </button>
                <SignalementModal
                  isOpen={isReportModalOpen}
                  onClose={() => {
                    setIsReportModalOpen(false)
                  }}
                  targetId={comment.id}
                  type="commentaire"
                />
              </>
            ) : null}
          </div>
        ) : null}
        {comment.edited_at !== null && !editing ? (
          <span style={{ fontSize: 11, color: 'var(--c-text-faint)', fontStyle: 'italic' }}>
            modifi&eacute;
          </span>
        ) : null}
      </div>

      {/* Dialog suppression */}
      <AlertDialog open={showDeleteDialog} onOpenChange={setShowDeleteDialog}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Supprimer ce commentaire ?</AlertDialogTitle>
            <AlertDialogDescription>
              Cette action est irreversible. Le commentaire sera masque pour tous.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isPending}>Annuler</AlertDialogCancel>
            <AlertDialogAction variant="destructive" onClick={handleDelete} disabled={isPending}>
              {isPending ? 'Suppression...' : 'Supprimer'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </li>
  )
}
