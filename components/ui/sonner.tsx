'use client'

import { Toaster as Sonner, type ToasterProps } from 'sonner'

export function Toaster(props: ToasterProps) {
  return (
    <Sonner
      position="bottom-center"
      toastOptions={{
        style: {
          // Toast encre sur fond clair : surface #0F172A du design (Surface: ink)
          background: 'var(--c-primary, #0f172a)',
          color: '#ffffff',
          border: '1px solid rgba(255,255,255,0.12)',
          borderRadius: '16px',
          fontSize: '0.875rem',
          boxShadow: 'var(--sh-hero)',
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
