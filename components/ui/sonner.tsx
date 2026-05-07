'use client'

import { Toaster as Sonner, type ToasterProps } from 'sonner'

export function Toaster(props: ToasterProps) {
  return (
    <Sonner
      position="bottom-center"
      toastOptions={{
        style: {
          background: 'var(--color-surface-raised, #1E2420)',
          color: 'var(--color-text, #e8efe9)',
          border: '1px solid rgba(122,158,126,0.2)',
          borderRadius: '1rem',
          fontSize: '0.875rem',
        },
        classNames: {
          error: 'border-red-500/30',
          success: 'border-green-500/30',
          info: 'border-blue-500/30',
        },
      }}
      visibleToasts={3}
      {...props}
    />
  )
}
