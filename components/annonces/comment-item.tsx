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

function getInitials(nom: string | null): string {
  if (!nom) return '?'
  return nom
    .split(' ')
    .slice(0, 2)
    .map((n) => n[0]?.toUpperCase() ?? '')
    .join('')
    .slice(0, 2)
}

function isWithin5Min(createdAt: string, now: number): boolean {
  return now - new Date(createdAt).getTime() < 5 * 60 * 1000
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
    const id = setInterval(() => { setNow(Date.now()) }, 10_000)
    return () => { clearInterval(id) }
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
        toast.success('Commentaire modifié.')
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
        toast.success('Commentaire supprimé.')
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
    <li className="flex gap-3">
      {/* Avatar */}
      <div
        aria-hidden="true"
        className="bg-primary/10 text-primary mt-0.5 flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-full text-xs font-semibold"
      >
        {comment.author_photo !== null ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={comment.author_photo}
            alt=""
            className="h-full w-full rounded-full object-cover"
          />
        ) : (
          getInitials(comment.author_nom)
        )}
      </div>

      {/* Main content */}
      <div className="min-w-0 flex-1">
        {/* Meta row */}
        <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
          <span className="text-sm font-medium">{authorName}</span>
          <time dateTime={comment.created_at} className="text-muted-foreground text-xs">
            {relativeDate}
          </time>
          {comment.edited_at !== null ? (
            <span className="text-muted-foreground text-xs italic">modifié</span>
          ) : null}
        </div>

        {/* Content */}
        {isDeleted ? (
          <p className="text-muted-foreground mt-1 text-sm italic">[Commentaire supprimé]</p>
        ) : editing ? (
          <div className="mt-1">
            <label className="sr-only" htmlFor={`edit-${comment.id}`}>
              Modifier votre commentaire
            </label>
            <textarea
              id={`edit-${comment.id}`}
              value={editText}
              onChange={(e) => { setEditText(e.target.value) }}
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
            <div className="mt-1 flex items-center gap-2">
              <span className="text-muted-foreground text-xs">{editText.length}/500</span>
              <div className="ml-auto flex gap-2">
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
                  {isPending ? 'Envoi…' : 'Valider'}
                </Button>
              </div>
            </div>
          </div>
        ) : (
          <p className="mt-1 break-words text-sm">{comment.contenu}</p>
        )}

        {/* Action buttons */}
        {!isDeleted && !editing ? (
          <div className="mt-1 flex gap-3">
            {editable ? (
              <button
                type="button"
                onClick={() => { setEditing(true) }}
                className="text-muted-foreground hover:text-foreground text-xs underline-offset-2 hover:underline"
                aria-label={`Modifier le commentaire de ${authorName}`}
              >
                Modifier
              </button>
            ) : null}
            {isOwnComment ? (
              <button
                type="button"
                onClick={() => { setShowDeleteDialog(true) }}
                className="text-muted-foreground hover:text-destructive text-xs underline-offset-2 hover:underline"
                aria-label={`Supprimer le commentaire de ${authorName}`}
              >
                Supprimer
              </button>
            ) : null}
            {/* Signaler */}
            {currentUserId !== null && !isOwnComment ? (
              <>
                <button
                  type="button"
                  onClick={() => { setIsReportModalOpen(true); }}
                  className="text-muted-foreground hover:text-foreground text-xs underline-offset-2 hover:underline"
                  aria-label="Signaler ce commentaire"
                >
                  Signaler
                </button>
                <SignalementModal
                  isOpen={isReportModalOpen}
                  onClose={() => { setIsReportModalOpen(false); }}
                  targetId={comment.id}
                  type="commentaire"
                />
              </>
            ) : null}
          </div>
        ) : null}
      </div>

      {/* Delete confirmation dialog */}
      <AlertDialog open={showDeleteDialog} onOpenChange={setShowDeleteDialog}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Supprimer ce commentaire ?</AlertDialogTitle>
            <AlertDialogDescription>
              Cette action est irréversible. Le commentaire sera masqué pour tous.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isPending}>Annuler</AlertDialogCancel>
            <AlertDialogAction variant="destructive" onClick={handleDelete} disabled={isPending}>
              {isPending ? 'Suppression…' : 'Supprimer'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </li>
  )
}
