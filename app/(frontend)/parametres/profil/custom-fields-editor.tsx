'use client'

import { useCallback } from 'react'
import {
  CUSTOM_FIELD_LABELS,
  formatCustomLabel,
  validateCustomKey,
} from '@/lib/profile/custom-field-labels'

interface CustomFieldsEditorProps {
  value: Record<string, string> | null
  onChange: (value: Record<string, string> | null) => void
}

const SUGGESTIONS = Object.keys(CUSTOM_FIELD_LABELS)

export function CustomFieldsEditor({ value, onChange }: CustomFieldsEditorProps) {
  const fields = value ?? {}
  const keys = Object.keys(fields)
  const canAdd = keys.length < 8

  const update = useCallback(
    (next: Record<string, string> | null) => {
      onChange(next && Object.keys(next).length > 0 ? next : null)
    },
    [onChange],
  )

  const handleAdd = useCallback(() => {
    if (!canAdd) return
    const next = { ...fields, '': '' }
    update(next)
  }, [fields, canAdd, update])

  const handleKeyChange = useCallback(
    (oldKey: string, newKey: string) => {
      if (newKey === oldKey) return
      const next: Record<string, string> = {}
      for (const [k, v] of Object.entries(fields)) {
        if (k === oldKey) {
          if (newKey.trim()) next[newKey.trim()] = v
        } else {
          next[k] = v
        }
      }
      update(next)
    },
    [fields, update],
  )

  const handleValueChange = useCallback(
    (key: string, newValue: string) => {
      const next = { ...fields, [key]: newValue }
      update(next)
    },
    [fields, update],
  )

  const handleRemove = useCallback(
    (key: string) => {
      const { [key]: _removed, ...rest } = fields
      void _removed
      update(rest)
    },
    [fields, update],
  )

  return (
    <div className="space-y-3">
      {keys.map((key) => {
        const label = formatCustomLabel(key)
        const keyValid = validateCustomKey(key).valid
        return (
          <div key={key} className="flex items-start gap-2">
            <div className="flex-1">
              <input
                list="custom-key-suggestions"
                value={key}
                onChange={(e) => {
                  handleKeyChange(key, e.target.value)
                }}
                placeholder="clé (ex: instagram)"
                className={[
                  'w-full rounded-lg border bg-[var(--color-surface)] px-3 py-2 text-sm outline-none',
                  'focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)]',
                  keyValid
                    ? 'border-[var(--color-border)]/40 text-[var(--color-text-primary)]'
                    : 'border-red-300 text-red-500',
                ].join(' ')}
              />
              <datalist id="custom-key-suggestions">
                {SUGGESTIONS.map((s) => (
                  <option key={s} value={s} />
                ))}
              </datalist>
            </div>
            <div className="flex-[2]">
              <input
                value={fields[key]}
                onChange={(e) => {
                  handleValueChange(key, e.target.value)
                }}
                placeholder={CUSTOM_FIELD_LABELS[key]?.placeholder ?? 'Valeur'}
                className="w-full rounded-lg border border-[var(--color-border)]/40 bg-[var(--color-surface)] px-3 py-2 text-sm text-[var(--color-text-primary)] outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)]"
              />
            </div>
            <button
              type="button"
              onClick={() => {
                handleRemove(key)
              }}
              aria-label={`Supprimer le champ ${label}`}
              className="mt-2 text-xs text-red-500 hover:underline"
            >
              ×
            </button>
          </div>
        )
      })}

      <button
        type="button"
        onClick={handleAdd}
        disabled={!canAdd}
        className={[
          'rounded-lg px-3 py-2 text-sm font-medium',
          canAdd
            ? 'bg-[var(--color-primary)]/10 text-[var(--color-primary)] hover:bg-[var(--color-primary)]/20'
            : 'cursor-not-allowed bg-gray-100 text-gray-400',
        ].join(' ')}
      >
        + Ajouter un champ
      </button>
    </div>
  )
}
