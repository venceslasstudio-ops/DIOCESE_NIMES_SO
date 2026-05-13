'use client'

import { forwardRef, useCallback, useEffect, useRef, useState } from 'react'
import { Mic, MicOff, Loader2 } from 'lucide-react'

import {
  isSpeechRecognitionSupported,
  isMicPermissionAvailable,
} from '@/lib/voice-search/capability'
import { useVoiceSearch, type VoiceSearchError } from './use-voice-search'

const ERROR_MESSAGES: Record<string, string> = {
  'no-speech': 'Aucune voix détectée',
  'audio-capture': 'Micro indisponible',
  'not-allowed': 'Accès au micro refusé. Pour réactiver, voir les paramètres du navigateur.',
  network: 'Reconnaissance vocale indisponible (réseau)',
}

interface VoiceSearchButtonProps {
  onResult: (transcript: string, isFinal: boolean) => void
  onError?: (message: string, code?: string) => void
  onStart?: () => void
  onEnd?: () => void
  enabled?: boolean
}

export const VoiceSearchButton = forwardRef<HTMLButtonElement, VoiceSearchButtonProps>(
  function VoiceSearchButton({ onResult, onError, onStart, onEnd, enabled = true }, ref) {
    const [supported, setSupported] = useState(false)
    const [permissionDenied, setPermissionDenied] = useState(false)
    const deniedToastShown = useRef(false)

    useEffect(() => {
      setSupported(isSpeechRecognitionSupported())
    }, [])

    useEffect(() => {
      void isMicPermissionAvailable().then((status) => {
        if (status === 'denied') {
          setPermissionDenied(true)
        }
      })
    }, [])

    const handleError = useCallback(
      (error: VoiceSearchError) => {
        if (error.code === 'not-allowed') {
          setPermissionDenied(true)
          if (!deniedToastShown.current) {
            deniedToastShown.current = true
            onError?.(ERROR_MESSAGES['not-allowed'] ?? 'Accès au micro refusé', error.code)
          }
        } else if (error.code !== 'aborted' && error.code !== 'service-not-allowed') {
          onError?.(ERROR_MESSAGES[error.code] ?? 'Erreur de reconnaissance vocale', error.code)
        }
      },
      [onError],
    )

    const { state, error, start, stop } = useVoiceSearch({
      onResult,
      onError: handleError,
      onEnd,
    })

    const handleClick = useCallback(() => {
      if (state === 'idle' || state === 'error') {
        onStart?.()
        void start()
      } else if (state === 'listening') {
        stop()
      }
    }, [state, start, stop, onStart])

    if (!supported || !enabled || permissionDenied) return null

    const isListening = state === 'listening'
    const isProcessing = state === 'processing'
    const isError = state === 'error'

    const ariaLabel = isListening ? 'Arrêter la recherche vocale (écoute)' : 'Recherche vocale'

    return (
      <button
        ref={ref}
        type="button"
        onClick={handleClick}
        aria-label={ariaLabel}
        aria-pressed={isListening}
        title={isError && error ? error.message : undefined}
        className={`focus-visible:ring-primary/40 relative flex h-8 w-8 items-center justify-center rounded-full transition-colors focus:outline-none focus-visible:ring-2 ${
          isListening
            ? 'bg-red-500/10 text-red-500'
            : isError
              ? 'text-muted-foreground/50'
              : 'text-muted-foreground hover:text-foreground hover:bg-muted/60'
        }`}
      >
        {isProcessing ? (
          <Loader2
            size={16}
            className="animate-spin motion-reduce:animate-none"
            aria-hidden="true"
          />
        ) : isListening ? (
          <>
            <Mic
              size={16}
              className="fill-current motion-safe:animate-pulse motion-reduce:opacity-70"
              aria-hidden="true"
            />
            <span className="sr-only">En écoute…</span>
          </>
        ) : isError ? (
          <MicOff size={16} aria-hidden="true" />
        ) : (
          <Mic size={16} aria-hidden="true" />
        )}
      </button>
    )
  },
)
