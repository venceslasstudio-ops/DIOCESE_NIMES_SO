'use client'

import { useState, useTransition, useCallback } from 'react'

import { IconPlus, IconSend, IconMic } from '@/components/design-system/primitives'
import { envoyerMessage } from '@/app/actions/envoyer-message'

interface MessageFormProps {
  conversationId: string
  onOptimisticMessage: (msg: {
    id: string
    conversation_id: string
    sender_id: string
    content: string
    created_at: string
    deleted_at: null
    _optimistic: true
  }) => void
  onRemoveOptimistic: (id: string) => void
  currentUserId: string
}

export function MessageForm({
  conversationId,
  onOptimisticMessage,
  onRemoveOptimistic,
  currentUserId,
}: MessageFormProps) {
  const [inputValue, setInputValue] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [isPending, startTransition] = useTransition()

  const handleSend = useCallback(() => {
    const content = inputValue.trim()
    if (!content || content.length > 2000) return

    const optimisticId = crypto.randomUUID()
    const optimisticMessage = {
      id: optimisticId,
      conversation_id: conversationId,
      sender_id: currentUserId,
      content,
      created_at: new Date().toISOString(),
      deleted_at: null,
      _optimistic: true as const,
    }

    onOptimisticMessage(optimisticMessage)
    setInputValue('')
    setError(null)

    startTransition(() => {
      const run = async (): Promise<void> => {
        const result = await envoyerMessage({ conversationId, content })
        if (!result.success) {
          onRemoveOptimistic(optimisticId)
          setError(result.error)
        }
      }
      run().catch(() => {
        /* ignore */
      })
    })
  }, [inputValue, conversationId, currentUserId, onOptimisticMessage, onRemoveOptimistic])

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      handleSend()
    }
  }

  const hasText = inputValue.trim().length > 0

  return (
    <div
      style={{
        padding: '8px 12px 12px',
        borderTop: '1px solid var(--c-divider)',
        background: 'var(--c-bg)',
        display: 'flex',
        alignItems: 'center',
        gap: 8,
      }}
    >
      {/* Error */}
      {error ? (
        <p
          style={{
            position: 'absolute',
            bottom: '100%',
            left: 12,
            right: 12,
            fontSize: 11,
            color: 'var(--c-urgent)',
            margin: 0,
            paddingBottom: 4,
          }}
        >
          {error}
        </p>
      ) : null}

      {/* Attachment button */}
      <button
        aria-label="Joindre une image ou un fichier"
        style={{
          width: 36,
          height: 36,
          borderRadius: 18,
          border: 'none',
          background: 'var(--c-neutral-100)',
          color: 'var(--c-text-muted)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          cursor: 'pointer',
          flexShrink: 0,
        }}
      >
        <IconPlus size={18} />
      </button>

      {/* Text input */}
      <div
        style={{
          flex: 1,
          minHeight: 38,
          borderRadius: 'var(--r-pill)',
          background: 'var(--c-neutral-100)',
          display: 'flex',
          alignItems: 'center',
          padding: '0 14px',
        }}
      >
        <textarea
          value={inputValue}
          onChange={(e) => {
            setInputValue(e.target.value)
          }}
          onKeyDown={handleKeyDown}
          placeholder="Message…"
          rows={1}
          maxLength={2000}
          disabled={isPending}
          aria-label="Écrire un message"
          style={{
            flex: 1,
            background: 'transparent',
            border: 'none',
            outline: 'none',
            resize: 'none',
            fontSize: 13.5,
            color: 'var(--c-text)',
            lineHeight: 1.4,
            padding: '10px 0',
            fontFamily: 'inherit',
          }}
        />
      </div>

      {/* Send / mic button */}
      <button
        onClick={hasText ? handleSend : undefined}
        disabled={isPending || (hasText && inputValue.length > 2000)}
        aria-label={hasText ? 'Envoyer' : 'Message vocal'}
        style={{
          width: 36,
          height: 36,
          borderRadius: 18,
          border: 'none',
          background: 'var(--c-secondary)',
          color: '#fff',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          cursor: hasText ? 'pointer' : 'default',
          flexShrink: 0,
          opacity: isPending ? 0.6 : 1,
          transition: 'opacity 0.15s',
        }}
      >
        {hasText ? <IconSend size={16} /> : <IconMic size={16} />}
      </button>
    </div>
  )
}
