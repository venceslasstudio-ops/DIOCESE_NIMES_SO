'use client'

import * as React from 'react'

import { Field } from '@/components/contributeur/primitives'

import { chipSlugFor, type ParoisseLite } from './config'
import type { FieldDef, FieldValue, FormValues } from './fields'

interface FieldInputProps {
  def: FieldDef
  values: FormValues
  paroisses: ParoisseLite[]
  error?: string
  onChange: (name: string, value: FieldValue) => void
}

const chipClass = (selected: boolean): string => (selected ? 'chip dark' : 'chip outline')

const CHIP_BTN_RESET: React.CSSProperties = { fontFamily: 'inherit', height: 32, fontSize: 12.5 }

/** Rend un champ du composer d'après sa définition (fields.ts). */
export const FieldInput: React.FC<FieldInputProps> = ({
  def,
  values,
  paroisses,
  error,
  onChange,
}) => {
  const value = values[def.name]

  switch (def.kind) {
    case 'text':
      return (
        <Field label={def.label} hint={def.hint} error={error} required={def.required}>
          <input
            className="input"
            type={def.inputMode === 'email' ? 'email' : def.inputMode === 'url' ? 'url' : 'text'}
            inputMode={def.inputMode}
            maxLength={def.maxLength}
            placeholder={def.placeholder}
            value={typeof value === 'string' ? value : ''}
            onChange={(e) => {
              onChange(def.name, e.target.value)
            }}
            aria-invalid={error ? true : undefined}
          />
        </Field>
      )

    case 'textarea':
      return (
        <Field label={def.label} hint={def.hint} error={error} required={def.required}>
          <textarea
            className="textarea"
            rows={def.rows ?? 5}
            maxLength={def.maxLength}
            placeholder={def.placeholder}
            value={typeof value === 'string' ? value : ''}
            onChange={(e) => {
              onChange(def.name, e.target.value)
            }}
            aria-invalid={error ? true : undefined}
          />
        </Field>
      )

    case 'chips':
      return (
        <Field label={def.label} hint={def.hint} error={error} required={def.required}>
          <div
            style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}
            role="group"
            aria-label={def.label}
          >
            {def.options.map((o) => {
              const selected = value === o.value
              return (
                <button
                  key={o.value}
                  type="button"
                  className={chipClass(selected)}
                  style={CHIP_BTN_RESET}
                  aria-pressed={selected}
                  onClick={() => {
                    onChange(def.name, o.value)
                  }}
                >
                  {o.label}
                </button>
              )
            })}
          </div>
        </Field>
      )

    case 'paroisse': {
      const selected = def.multi
        ? Array.isArray(value)
          ? value
          : []
        : typeof value === 'string' && value
          ? [value]
          : []
      return (
        <Field label={def.label} hint={def.hint} error={error} required={def.required}>
          <div
            style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}
            role="group"
            aria-label={def.label}
          >
            {paroisses.map((p) => {
              const id = String(p.id)
              const isOn = selected.includes(id)
              const chip = chipSlugFor(p.slug)
              return (
                <button
                  key={p.id}
                  type="button"
                  className={chipClass(isOn)}
                  style={CHIP_BTN_RESET}
                  aria-pressed={isOn}
                  onClick={() => {
                    if (def.multi) {
                      onChange(
                        def.name,
                        isOn ? selected.filter((s) => s !== id) : [...selected, id],
                      )
                    } else {
                      onChange(def.name, isOn ? '' : id)
                    }
                  }}
                >
                  <span
                    className="dot-color"
                    style={{
                      width: 6,
                      height: 6,
                      background: chip ? `var(--p-${chip})` : 'var(--c-text-muted)',
                    }}
                    aria-hidden="true"
                  />
                  {p.nomCourt ?? p.nom}
                </button>
              )
            })}
          </div>
        </Field>
      )
    }

    case 'datetime':
    case 'date':
      return (
        <Field label={def.label} hint={def.hint} error={error} required={def.required}>
          <input
            className="input"
            type={def.kind === 'datetime' ? 'datetime-local' : 'date'}
            max={def.max}
            value={typeof value === 'string' ? value : ''}
            onChange={(e) => {
              onChange(def.name, e.target.value)
            }}
            aria-invalid={error ? true : undefined}
            style={{ WebkitAppearance: 'none', appearance: 'none' }}
          />
        </Field>
      )

    case 'number':
      return (
        <Field label={def.label} hint={def.hint} error={error} required={def.required}>
          <input
            className="input"
            type="number"
            inputMode="numeric"
            min={def.min}
            placeholder={def.placeholder}
            value={typeof value === 'string' ? value : ''}
            onChange={(e) => {
              onChange(def.name, e.target.value)
            }}
            aria-invalid={error ? true : undefined}
          />
        </Field>
      )

    case 'toggle': {
      const on = value === true || value === 'true'
      return (
        <Field label={def.label} error={error}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <p
              style={{
                flex: 1,
                margin: 0,
                fontSize: 12,
                lineHeight: 1.5,
                color: 'var(--c-text-muted)',
              }}
            >
              {def.description}
            </p>
            <button
              type="button"
              className={`toggle ${on ? 'on' : ''}`}
              role="switch"
              aria-checked={on}
              aria-label={def.label}
              onClick={() => {
                onChange(def.name, !on)
              }}
            >
              <span className="knob" />
            </button>
          </div>
        </Field>
      )
    }
  }
}
