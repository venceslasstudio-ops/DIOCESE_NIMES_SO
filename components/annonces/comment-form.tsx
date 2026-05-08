'use client'

import { useRef, useState, useTransition } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { addComment } from '@/app/actions/commentaires'
import { trackEvent } from '@/lib/analytics/plausible'

interface Props {
  annonceId: string
  annonceSlug: string
  paroisseSlug: string
  currentUser: { id: string } | null
}

export function CommentForm({ annonceId, annonceSlug, paroisseSlug, currentUser }: Props) {
  const [text, setText] = useState('')
  const [isPending, startTransition] = useTransition()
  const textareaRef = useRef<HTMLTextAreaElement>(null)

  const resizeTextarea = () => {
    const ta = textareaRef.current
    if (!ta) return
    ta.style.height = 'auto'
    ta.style.height = `${String(Math.min(ta.scrollHeight, 200))}px`
  }

  const handleSubmit = (e: React.SyntheticEvent) => {
    e.preventDefault()
    const trimmed = text.trim()
    if (!trimmed || trimmed.length > 500) return

    startTransition(async () => {
      const result = await addComment({ annonceId, contenu: trimmed })
      if (result.ok) {
        setText('')
        if (textareaRef.current) textareaRef.current.style.height = 'auto'
        const bucket = trimmed.length < 100 ? '<100' : trimmed.length < 300 ? '100-300' : '300+'
        trackEvent('Comment Added', { paroisse: paroisseSlug, annonceSlug, length: bucket })
        toast.success('Commentaire publié.')
      } else {
        toast.error(result.error)
      }
    })
  }

  if (!currentUser) {
    return (
      <div
        role="region"
        aria-label="Formulaire commentaire désactivé"
        className="rounded-lg border border-dashed p-4 opacity-60"
      >
        <p className="text-muted-foreground text-sm">
          <button
            type="button"
            className="text-primary underline"
            onClick={() => {
              trackEvent('Comment Login Prompt')
            }}
          >
            Connectez-vous
          </button>{' '}
          pour commenter.
        </p>
      </div>
    )
  }

  const overLimit = text.length > 500
  const isEmpty = text.trim().length === 0

  return (
    <form onSubmit={handleSubmit} className="space-y-2">
      <label htmlFor="comment-textarea" className="text-sm font-medium">
        Ajouter un commentaire
      </label>
      <textarea
        id="comment-textarea"
        ref={textareaRef}
        value={text}
        onChange={(e) => { setText(e.target.value) }}
        onInput={resizeTextarea}
        maxLength={600}
        disabled={isPending}
        placeholder="Votre commentaire…"
        rows={2}
        aria-describedby="comment-char-count"
        className="border-input bg-background focus-visible:ring-ring w-full resize-none overflow-hidden rounded-lg border px-3 py-2 text-sm focus-visible:ring-2 focus-visible:outline-none disabled:opacity-50"
        style={{ minHeight: '5rem', maxHeight: '12.5rem', fieldSizing: 'content' }}
      />
      <div className="flex items-center justify-between">
        <span
          id="comment-char-count"
          aria-live="polite"
          className={`text-xs ${text.length > 450 ? 'text-destructive font-medium' : 'text-muted-foreground'}`}
        >
          {text.length}/500
        </span>
        <Button type="submit" size="sm" disabled={isPending || isEmpty || overLimit}>
          {isPending ? 'Envoi…' : 'Envoyer'}
        </Button>
      </div>
    </form>
  )
}
