'use client'

import React from 'react'

interface BioEditorProps {
  value: string | null
  onChange: (value: string | null) => void
}

export function BioEditor({ value, onChange }: BioEditorProps) {
  const text = value ?? ''
  const count = text.length
  const nearLimit = count > 480

  return (
    <div>
      <label
        htmlFor="bio"
        className="mb-1 block text-sm font-medium text-[var(--color-text-primary)]"
      >
        Bio
      </label>
      <textarea
        id="bio"
        rows={5}
        maxLength={500}
        value={text}
        onChange={(e) => {
          onChange(e.target.value || null)
        }}
        placeholder="Quelques mots sur vous…"
        className="w-full resize-none rounded-lg border border-[var(--color-border)]/40 bg-[var(--color-surface)] px-3 py-2 text-sm text-[var(--color-text-primary)] outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)]"
      />
      <div className="mt-1 flex justify-end">
        <span
          className={[
            'text-xs',
            nearLimit ? 'text-red-500' : 'text-[var(--color-text-primary)]/40',
          ].join(' ')}
        >
          {count} / 500
        </span>
      </div>
      <p className="mt-1 text-xs text-[var(--color-text-primary)]/40">
        Vous pouvez utiliser **gras**, *italique*, et [liens](https://example.com)
      </p>
    </div>
  )
}
