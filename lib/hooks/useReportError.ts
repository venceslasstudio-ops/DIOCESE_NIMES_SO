'use client'

import { useCallback } from 'react'
import { toast } from 'sonner'

import { logClientError } from '@/lib/logger/client'

interface ReportOptions {
  userMessage?: string
  extra?: Record<string, unknown>
}

export function useReportError() {
  return useCallback((error: unknown, options?: ReportOptions) => {
    logClientError(error, { extra: options?.extra })

    const message =
      options?.userMessage ?? "Une erreur inattendue s'est produite. Veuillez réessayer."
    toast.error(message)
  }, [])
}
