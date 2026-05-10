'use client'

import { useState, useTransition, useCallback } from 'react'
import { Send } from 'lucide-react'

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

  return (
    <div className="bg-background border-t px-4 py-3">
      {error ? <p className="text-destructive mb-2 text-xs">{error}</p> : null}
      <div className="flex items-end gap-2">
        <textarea
          value={inputValue}
          onChange={(e) => {
            setInputValue(e.target.value)
          }}
          onKeyDown={handleKeyDown}
          placeholder="Écrivez un message..."
          rows={1}
          maxLength={2000}
          className="bg-muted/50 focus:ring-primary min-h-[40px] flex-1 resize-none rounded-xl border px-3 py-2 text-sm outline-none focus:ring-1"
          disabled={isPending}
        />
        <button
          onClick={handleSend}
          disabled={!inputValue.trim() || isPending || inputValue.length > 2000}
          className="bg-primary text-primary-foreground hover:bg-primary/90 inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full transition-colors disabled:opacity-50"
          aria-label="Envoyer"
        >
          <Send className="h-4 w-4" />
        </button>
      </div>
      <p className="text-muted-foreground mt-1 text-right text-[10px]">{inputValue.length}/2000</p>
    </div>
  )
}
