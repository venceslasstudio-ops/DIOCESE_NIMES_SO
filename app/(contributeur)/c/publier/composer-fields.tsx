'use client'

import * as React from 'react'

import {
  Description,
  ErrorMessage,
  FieldError,
  Input,
  Label,
  NumberField,
  Switch,
  TextArea,
  TextField,
} from '@heroui/react'

import { DatePicker } from '@/components/contributeur/date-picker'
import { I } from '@/components/contributeur/icons'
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

// ── Styles partagés (tokens contributeur) ────────────────────
// Inputs : hauteur ≥ 44 px et corps ≥ 15 px (presbytie) — cf. tokens.css
// `.c-app .input` (48 px / 15 px), répliqué sur les contrôles HeroUI.
const FIELD_ROOT_STYLE: React.CSSProperties = { marginBottom: 14, width: '100%' }

const LABEL_ROW_STYLE: React.CSSProperties = {
  display: 'flex',
  justifyContent: 'space-between',
  alignItems: 'center',
  gap: 8,
  marginBottom: 6,
}

const LABEL_STYLE: React.CSSProperties = {
  fontSize: 11.5,
  fontWeight: 600,
  color: 'var(--c-text)',
}

const HINT_STYLE: React.CSSProperties = { fontSize: 10, color: 'var(--c-text-muted)' }

const INPUT_STYLE: React.CSSProperties = {
  minHeight: 48,
  fontSize: 15,
  fontFamily: 'var(--ff-body)',
}

const TEXTAREA_STYLE: React.CSSProperties = {
  fontSize: 15,
  fontFamily: 'var(--ff-body)',
  lineHeight: 1.5,
}

const ERROR_STYLE: React.CSSProperties = {
  fontSize: 10.5,
  color: 'var(--c-warning)',
  marginTop: 5,
  display: 'inline-flex',
  gap: 4,
  alignItems: 'center',
}

const chipClass = (selected: boolean): string => (selected ? 'chip dark' : 'chip outline')

// Chips : zone tactile élargie (36 px) + coche de sélection. Les états
// press/focus viennent de tokens.css (`.chip:active`, `.chip:focus-visible`).
const CHIP_BTN_RESET: React.CSSProperties = { fontFamily: 'inherit', height: 36, fontSize: 13 }

/** Rangée label + hint, partagée par les champs HeroUI (rendu maison). */
const LabelRow: React.FC<{ label: string; hint?: string; required?: boolean }> = ({
  label,
  hint,
  required,
}) => (
  <div style={LABEL_ROW_STYLE}>
    <Label style={LABEL_STYLE}>
      {label}
      {required ? (
        <span aria-hidden="true" style={{ color: 'var(--c-warning)', marginLeft: 4 }}>
          *
        </span>
      ) : null}
    </Label>
    {hint ? <Description style={HINT_STYLE}>{hint}</Description> : null}
  </div>
)

/** Erreur HeroUI (rendue uniquement quand le champ est isInvalid). */
const FieldErrorLine: React.FC<{ error?: string }> = ({ error }) =>
  error ? (
    <FieldError style={ERROR_STYLE}>
      <I.warning size={11} aria-hidden="true" /> {error}
    </FieldError>
  ) : null

/**
 * Rend un champ du composer d'après sa définition (fields.ts).
 * Champs texte / textarea / nombre / toggle : HeroUI v3 (react-aria) —
 * label, description et erreur reliés par le contexte du field.
 * Chips, paroisses et dates : rendu maison conservé (identité visuelle),
 * a11y via le render-prop de `Field` (id / aria-labelledby / errorId).
 */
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
        <TextField
          type={def.inputMode === 'email' ? 'email' : def.inputMode === 'url' ? 'url' : 'text'}
          inputMode={def.inputMode}
          value={typeof value === 'string' ? value : ''}
          onChange={(v) => {
            onChange(def.name, v)
          }}
          isInvalid={Boolean(error)}
          fullWidth
          style={FIELD_ROOT_STYLE}
        >
          <LabelRow label={def.label} hint={def.hint} required={def.required} />
          <Input
            placeholder={def.placeholder}
            maxLength={def.maxLength}
            style={INPUT_STYLE}
            fullWidth
          />
          <FieldErrorLine error={error} />
        </TextField>
      )

    case 'textarea':
      return (
        <TextField
          value={typeof value === 'string' ? value : ''}
          onChange={(v) => {
            onChange(def.name, v)
          }}
          isInvalid={Boolean(error)}
          fullWidth
          style={FIELD_ROOT_STYLE}
        >
          <LabelRow label={def.label} hint={def.hint} required={def.required} />
          <TextArea
            rows={def.rows ?? 5}
            maxLength={def.maxLength}
            placeholder={def.placeholder}
            style={TEXTAREA_STYLE}
            fullWidth
          />
          <FieldErrorLine error={error} />
        </TextField>
      )

    case 'chips':
      return (
        <Field label={def.label} hint={def.hint} error={error} required={def.required}>
          {(a11y) => (
            <div
              id={a11y.id}
              style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}
              role="group"
              aria-labelledby={a11y.labelId}
              aria-describedby={a11y.errorId}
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
                    {selected ? <I.check size={13} aria-hidden="true" /> : null}
                    {o.label}
                  </button>
                )
              })}
            </div>
          )}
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
          {(a11y) => (
            <div
              id={a11y.id}
              style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}
              role="group"
              aria-labelledby={a11y.labelId}
              aria-describedby={a11y.errorId}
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
                    {isOn ? <I.check size={13} aria-hidden="true" /> : null}
                  </button>
                )
              })}
            </div>
          )}
        </Field>
      )
    }

    case 'datetime':
    case 'date':
      return (
        <Field label={def.label} hint={def.hint} error={error} required={def.required}>
          {(a11y) => (
            <DatePicker
              id={a11y.id}
              withTime={def.kind === 'datetime'}
              max={def.max}
              value={typeof value === 'string' ? value : ''}
              onChange={(v) => {
                onChange(def.name, v)
              }}
              aria-invalid={error ? true : undefined}
              aria-describedby={a11y.errorId}
            />
          )}
        </Field>
      )

    case 'number': {
      const num = typeof value === 'string' && value !== '' ? Number(value) : NaN
      return (
        <NumberField
          value={num}
          onChange={(n) => {
            onChange(def.name, Number.isNaN(n) ? '' : String(n))
          }}
          minValue={def.min}
          formatOptions={{ maximumFractionDigits: 0 }}
          isInvalid={Boolean(error)}
          fullWidth
          style={FIELD_ROOT_STYLE}
        >
          <LabelRow label={def.label} hint={def.hint} required={def.required} />
          <NumberField.Group style={{ minHeight: 48 }}>
            <NumberField.DecrementButton
              aria-label="Diminuer"
              style={{ minWidth: 44, minHeight: 44 }}
            />
            <NumberField.Input placeholder={def.placeholder} style={INPUT_STYLE} />
            <NumberField.IncrementButton
              aria-label="Augmenter"
              style={{ minWidth: 44, minHeight: 44 }}
            />
          </NumberField.Group>
          <FieldErrorLine error={error} />
        </NumberField>
      )
    }

    case 'toggle': {
      const on = value === true || value === 'true'
      return (
        <div style={FIELD_ROOT_STYLE}>
          <Switch
            isSelected={on}
            onChange={(v) => {
              onChange(def.name, v)
            }}
            size="lg"
            style={{ display: 'flex', alignItems: 'flex-start', gap: 12, width: '100%' }}
          >
            <Switch.Content style={{ flex: 1, minWidth: 0 }}>
              <span style={{ display: 'block', ...LABEL_STYLE }}>{def.label}</span>
              {def.description ? (
                <span
                  style={{
                    display: 'block',
                    marginTop: 3,
                    fontSize: 12,
                    lineHeight: 1.5,
                    color: 'var(--c-text-muted)',
                  }}
                >
                  {def.description}
                </span>
              ) : null}
            </Switch.Content>
            <Switch.Control style={{ flexShrink: 0 }}>
              <Switch.Thumb />
            </Switch.Control>
          </Switch>
          {error ? (
            <ErrorMessage role="alert" style={ERROR_STYLE}>
              <I.warning size={11} aria-hidden="true" /> {error}
            </ErrorMessage>
          ) : null}
        </div>
      )
    }
  }
}
