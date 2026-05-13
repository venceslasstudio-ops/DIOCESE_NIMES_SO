'use client'

import { useCallback, useEffect, useRef, useState } from 'react'

declare global {
  interface Window {
    SpeechRecognition?: new () => SpeechRecognition
    webkitSpeechRecognition?: new () => SpeechRecognition
  }
}

interface SpeechRecognition extends EventTarget {
  lang: string
  continuous: boolean
  interimResults: boolean
  start(): void
  stop(): void
  abort(): void
  onresult: ((event: SpeechRecognitionEvent) => void) | null
  onerror: ((event: SpeechRecognitionErrorEvent) => void) | null
  onend: (() => void) | null
}

interface SpeechRecognitionEvent extends Event {
  resultIndex: number
  results: SpeechRecognitionResultList
}

interface SpeechRecognitionResultList {
  length: number
  [index: number]: SpeechRecognitionResult
}

interface SpeechRecognitionResult {
  isFinal: boolean
  length: number
  [index: number]: SpeechRecognitionAlternative
}

interface SpeechRecognitionAlternative {
  transcript: string
  confidence: number
}

interface SpeechRecognitionErrorEvent extends Event {
  error: string
  message: string
}

export interface VoiceSearchError {
  code:
    | 'no-speech'
    | 'audio-capture'
    | 'not-allowed'
    | 'network'
    | 'aborted'
    | 'service-not-allowed'
    | 'unknown'
  message: string
}

export interface UseVoiceSearchOptions {
  lang?: string
  continuous?: boolean
  interimResults?: boolean
  onResult: (transcript: string, isFinal: boolean) => void
  onError?: (error: VoiceSearchError) => void
  onEnd?: () => void
}

export interface VoiceSearchControls {
  state: 'idle' | 'listening' | 'processing' | 'error'
  error: VoiceSearchError | null
  start: () => Promise<void>
  stop: () => void
  reset: () => void
}

const NO_SPEECH_TIMEOUT = 8000
const MAX_DURATION = 30000

function getRecognition(): SpeechRecognition | null {
  const Ctor =
    (window as unknown as { SpeechRecognition?: new () => SpeechRecognition }).SpeechRecognition ??
    (window as unknown as { webkitSpeechRecognition?: new () => SpeechRecognition })
      .webkitSpeechRecognition
  if (!Ctor) return null
  return new Ctor()
}

export function useVoiceSearch(options: UseVoiceSearchOptions): VoiceSearchControls {
  const {
    lang = 'fr-FR',
    continuous = false,
    interimResults = true,
    onResult,
    onError,
    onEnd,
  } = options
  const [state, setState] = useState<'idle' | 'listening' | 'processing' | 'error'>('idle')
  const [error, setError] = useState<VoiceSearchError | null>(null)
  const stateRef = useRef(state)
  stateRef.current = state
  const recognitionRef = useRef<SpeechRecognition | null>(null)
  const noSpeechTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const maxDurationTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const onResultRef = useRef(onResult)
  const onErrorRef = useRef(onError)
  const onEndRef = useRef(onEnd)
  onResultRef.current = onResult
  onErrorRef.current = onError
  onEndRef.current = onEnd

  const clearTimers = useCallback(() => {
    if (noSpeechTimerRef.current) {
      clearTimeout(noSpeechTimerRef.current)
      noSpeechTimerRef.current = null
    }
    if (maxDurationTimerRef.current) {
      clearTimeout(maxDurationTimerRef.current)
      maxDurationTimerRef.current = null
    }
  }, [])

  const stop = useCallback(() => {
    clearTimers()
    const rec = recognitionRef.current
    if (rec) {
      try {
        rec.stop()
      } catch {
        /* already stopped */
      }
    }
    setState('idle')
  }, [clearTimers])

  const start = useCallback(() => {
    const rec = getRecognition()
    if (!rec) {
      const err: VoiceSearchError = { code: 'unknown', message: 'SpeechRecognition non supporté' }
      setError(err)
      setState('error')
      onErrorRef.current?.(err)
      return Promise.resolve()
    }

    recognitionRef.current = rec
    rec.lang = lang
    rec.continuous = continuous
    rec.interimResults = interimResults

    rec.onresult = (event: SpeechRecognitionEvent) => {
      if (noSpeechTimerRef.current) {
        clearTimeout(noSpeechTimerRef.current)
        noSpeechTimerRef.current = null
      }
      let interim = ''
      let final = ''
      for (let i = event.resultIndex; i < event.results.length; i++) {
        const r = event.results[i]
        if (!r?.[0]) continue
        if (r.isFinal) {
          final += r[0].transcript
        } else {
          interim += r[0].transcript
        }
      }
      if (interim) onResultRef.current(interim, false)
      if (final) {
        setState('processing')
        onResultRef.current(final, true)
        setTimeout(() => {
          stop()
        }, 200)
      }
    }

    rec.onerror = (event: Event) => {
      const e = event as SpeechRecognitionErrorEvent
      clearTimers()
      const code = (e.error || 'unknown') as VoiceSearchError['code']
      const err: VoiceSearchError = { code, message: e.message || code }
      setError(err)
      setState('error')
      onErrorRef.current?.(err)
    }

    rec.onend = () => {
      clearTimers()
      if (stateRef.current !== 'error') setState('idle')
      onEndRef.current?.()
    }

    try {
      rec.start()
      setState('listening')
      setError(null)

      noSpeechTimerRef.current = setTimeout(() => {
        const err: VoiceSearchError = { code: 'no-speech', message: 'Aucune voix détectée' }
        setError(err)
        setState('error')
        onErrorRef.current?.(err)
        try {
          rec.stop()
        } catch {
          /* ignore */
        }
      }, NO_SPEECH_TIMEOUT)

      maxDurationTimerRef.current = setTimeout(() => {
        try {
          rec.stop()
        } catch {
          /* ignore */
        }
      }, MAX_DURATION)
    } catch {
      const err: VoiceSearchError = { code: 'unknown', message: 'Erreur au démarrage' }
      setError(err)
      setState('error')
      onErrorRef.current?.(err)
    }
    return Promise.resolve()
  }, [lang, continuous, interimResults, stop, clearTimers])

  const reset = useCallback(() => {
    stop()
    setError(null)
    setState('idle')
  }, [stop])

  useEffect(() => {
    return () => {
      clearTimers()
      try {
        recognitionRef.current?.stop()
      } catch {
        /* ignore */
      }
    }
  }, [clearTimers])

  return { state, error, start, stop, reset }
}
