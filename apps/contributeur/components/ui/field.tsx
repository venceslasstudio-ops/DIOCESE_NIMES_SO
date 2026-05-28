import type { ReactNode } from 'react'
import { TriangleAlert } from 'lucide-react'

type FieldProps = {
  label: string
  hint?: string
  error?: string
  required?: boolean
  children: ReactNode
}

export function Field({ label, hint, error, required, children }: FieldProps) {
  return (
    <div style={{ marginBottom: 14 }}>
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          marginBottom: 6,
          alignItems: 'center',
        }}
      >
        <span
          style={{
            fontSize: 11.5,
            fontWeight: 600,
            color: 'var(--c-text)',
          }}
        >
          {label}
          {required && <span style={{ color: 'var(--c-warning)', marginLeft: 4 }}>*</span>}
        </span>
        {hint && <span style={{ fontSize: 10, color: 'var(--c-text-muted)' }}>{hint}</span>}
      </div>
      {children}
      {error && (
        <div
          style={{
            fontSize: 10.5,
            color: 'var(--c-warning)',
            marginTop: 5,
            display: 'inline-flex',
            gap: 4,
            alignItems: 'center',
          }}
        >
          <TriangleAlert size={11} /> {error}
        </div>
      )}
    </div>
  )
}
