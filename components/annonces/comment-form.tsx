'use client'

import { useRef, useState, useTransition } from 'react'
import { toast } from 'sonner'
import { addComment } from '@/app/actions/commentaires'
import { trackEvent } from '@/lib/analytics/plausible'
import Link from 'next/link'

interface Props {
  annonceId: string
  annonceSlug: string
  paroisseSlug: string
  currentUser: { id: string } | null
}

const SendIcon = () => (
  <svg
    aria-hidden="true"
    width={16}
    height={16}
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth={1.6}
    strokeLinecap="round"
    strokeLinejoin="round"
  >
    <path d="M22 2 11 13M22 2l-7 20-4-9-9-4z" />
  </svg>
)

export function CommentForm({ annonceId, annonceSlug, paroisseSlug, currentUser }: Props) {
  const [text, setText] = useState('')
  const [isPending, startTransition] = useTransition()
  const inputRef = useRef<HTMLInputElement>(null)

  const handleSubmit = (e: React.SyntheticEvent) => {
    e.preventDefault()
    const trimmed = text.trim()
    if (!trimmed || trimmed.length > 500) return

    startTransition(async () => {
      const result = await addComment({ annonceId, contenu: trimmed })
      if (result.ok) {
        setText('')
        const bucket = trimmed.length < 100 ? '<100' : trimmed.length < 300 ? '100-300' : '300+'
        trackEvent('Comment Added', { paroisse: paroisseSlug, annonceSlug, length: bucket })
        toast.success('Commentaire publie.')
      } else {
        toast.error(result.error)
      }
    })
  }

  // Utilisateur non connecte — composer desactive avec CTA verification
  if (!currentUser) {
    return (
      <div
        role="region"
        aria-label="Formulaire commentaire desactive"
        style={{
          padding: '12px 14px',
          borderRadius: 'var(--r-3)',
          border: '1px solid var(--c-border)',
          background: 'var(--c-neutral-100)',
          fontSize: 13,
          color: 'var(--c-text-muted)',
        }}
      >
        <button
          type="button"
          style={{
            color: 'var(--c-secondary)',
            background: 'none',
            border: 'none',
            cursor: 'pointer',
            padding: 0,
            textDecoration: 'underline',
          }}
          onClick={() => {
            window.location.href = '/connexion'
          }}
        >
          Connectez-vous
        </button>{' '}
        pour commenter. Votre compte doit être{' '}
        <Link
          href="/parametres/verification"
          style={{ color: 'var(--c-secondary)', fontWeight: 500 }}
        >
          vérifié
        </Link>{' '}
        pour participer.
      </div>
    )
  }

  const overLimit = text.length > 500
  const isEmpty = text.trim().length === 0

  return (
    <form onSubmit={handleSubmit}>
      {/* Composer canvas : border r-3 padding 6 6 6 12, input transparent + bouton send */}
      <div
        style={{
          display: 'flex',
          gap: 8,
          border: '1px solid var(--c-border)',
          borderRadius: 'var(--r-3)',
          padding: '6px 6px 6px 12px',
          background: 'var(--c-surface)',
          alignItems: 'center',
        }}
      >
        <label htmlFor="comment-input" className="sr-only">
          Ajouter un commentaire
        </label>
        <input
          id="comment-input"
          ref={inputRef}
          type="text"
          value={text}
          onChange={(e) => {
            setText(e.target.value)
          }}
          maxLength={600}
          disabled={isPending}
          placeholder="Ajouter un commentaire..."
          aria-describedby="comment-char-count"
          style={{
            flex: 1,
            border: 'none',
            outline: 'none',
            fontSize: 14,
            fontFamily: 'inherit',
            color: 'var(--c-text)',
            background: 'transparent',
            minWidth: 0,
          }}
        />
        <button
          type="submit"
          disabled={isPending || isEmpty || overLimit}
          aria-label="Envoyer le commentaire"
          style={{
            width: 36,
            height: 36,
            borderRadius: '50%',
            border: 'none',
            background:
              isPending || isEmpty || overLimit ? 'var(--c-neutral-200)' : 'var(--c-secondary)',
            color: '#fff',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            cursor: isPending || isEmpty || overLimit ? 'not-allowed' : 'pointer',
            flexShrink: 0,
            transition: 'background 0.15s',
          }}
        >
          {isPending ? <span style={{ fontSize: 11 }}>...</span> : <SendIcon />}
        </button>
      </div>
      {/* Compteur caracteres — classe "destructive" quand > 450 chars */}
      {text.length > 450 ? (
        <span
          id="comment-char-count"
          aria-live="polite"
          className="text-destructive text-xs font-medium"
          style={{ display: 'block', marginTop: 4, fontSize: 11 }}
        >
          {text.length}/500
        </span>
      ) : (
        <span id="comment-char-count" className="sr-only" aria-live="polite">
          {text.length}/500
        </span>
      )}
    </form>
  )
}
