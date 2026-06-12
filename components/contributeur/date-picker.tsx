'use client'

// Date picker FR maison pour l'espace contributeur (composer /c/publier).
// Remplace les <input type="date|datetime-local"> natifs : calendrier mensuel
// en français, navigation clavier (flèches, Entrée, Échap), heure optionnelle.
// Valeur émise au même format que les inputs natifs : `YYYY-MM-DD` ou
// `YYYY-MM-DDTHH:mm` — la server action (zod localDate) reste inchangée.

import * as React from 'react'

import { I } from './icons'

import {
  addMonths,
  formatValueFr,
  fromValue,
  monthGrid,
  monthLabel,
  sameDay,
  toValue,
  WEEKDAYS,
} from './date-picker-utils'

export interface DatePickerProps {
  id?: string
  value: string
  onChange: (value: string) => void
  /** Affiche la sélection d'heure (équivalent datetime-local). */
  withTime?: boolean
  /** Jour minimum/maximum sélectionnable (YYYY-MM-DD). */
  min?: string
  max?: string
  placeholder?: string
  'aria-invalid'?: boolean
  'aria-describedby'?: string
}

export const DatePicker: React.FC<DatePickerProps> = ({
  id,
  value,
  onChange,
  withTime = false,
  min,
  max,
  placeholder = 'Choisir une date',
  'aria-invalid': ariaInvalid,
  'aria-describedby': ariaDescribedby,
}) => {
  const parsed = fromValue(value)
  const [open, setOpen] = React.useState(false)
  const [viewMonth, setViewMonth] = React.useState<Date>(parsed.date ?? new Date())
  const [focusDay, setFocusDay] = React.useState<Date | null>(null)
  const rootRef = React.useRef<HTMLDivElement>(null)
  const triggerRef = React.useRef<HTMLButtonElement>(null)
  const gridRef = React.useRef<HTMLDivElement>(null)

  const close = React.useCallback((refocus = true) => {
    setOpen(false)
    setFocusDay(null)
    if (refocus) triggerRef.current?.focus()
  }, [])

  // Fermeture au clic extérieur.
  React.useEffect(() => {
    if (!open) return
    const onDown = (e: PointerEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) close(false)
    }
    document.addEventListener('pointerdown', onDown)
    return () => {
      document.removeEventListener('pointerdown', onDown)
    }
  }, [open, close])

  // Focus clavier : suit la cellule active dans la grille.
  React.useEffect(() => {
    if (!open || !focusDay) return
    const btn = gridRef.current?.querySelector<HTMLButtonElement>('[data-focus="true"]')
    btn?.focus()
  }, [open, focusDay, viewMonth])

  const inRange = (d: Date): boolean => {
    const iso = toValue(d, false)
    if (min && iso < min) return false
    if (max && iso > max) return false
    return true
  }

  const pick = (d: Date) => {
    onChange(toValue(d, withTime, parsed.time ?? '09:00'))
    if (!withTime) close()
  }

  const moveFocus = (days: number) => {
    const base = focusDay ?? parsed.date ?? new Date()
    const next = new Date(base)
    next.setDate(next.getDate() + days)
    setFocusDay(next)
    if (
      next.getMonth() !== viewMonth.getMonth() ||
      next.getFullYear() !== viewMonth.getFullYear()
    ) {
      setViewMonth(next)
    }
  }

  const onGridKeyDown = (e: React.KeyboardEvent) => {
    const map: Record<string, number> = {
      ArrowLeft: -1,
      ArrowRight: 1,
      ArrowUp: -7,
      ArrowDown: 7,
    }
    const delta = map[e.key]
    if (delta !== undefined) {
      e.preventDefault()
      moveFocus(delta)
    } else if (e.key === 'Escape') {
      e.preventDefault()
      close()
    }
  }

  const today = new Date()
  const weeks = monthGrid(viewMonth)
  const label = parsed.date ? formatValueFr(parsed.date, withTime ? parsed.time : undefined) : ''

  const navBtn: React.CSSProperties = {
    width: 30,
    height: 30,
    borderRadius: 10,
    border: '1px solid var(--c-border)',
    background: 'var(--c-surface)',
    color: 'var(--c-text)',
    display: 'grid',
    placeItems: 'center',
    cursor: 'pointer',
  }

  return (
    <div ref={rootRef} style={{ position: 'relative' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
        <button
          ref={triggerRef}
          id={id}
          type="button"
          className="input"
          aria-haspopup="dialog"
          aria-expanded={open}
          data-invalid={ariaInvalid ? 'true' : undefined}
          aria-describedby={ariaDescribedby}
          onClick={() => {
            setOpen((o) => !o)
            if (!open) {
              setViewMonth(parsed.date ?? new Date())
              setFocusDay(parsed.date ?? new Date())
            }
          }}
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 8,
            flex: 1,
            minWidth: 0,
            textAlign: 'left',
            cursor: 'pointer',
            color: label ? 'var(--c-text)' : 'var(--c-text-mute2)',
          }}
        >
          <I.calendar size={15} color="var(--c-text-muted)" aria-hidden="true" />
          <span style={{ flex: 1, minWidth: 0 }}>{label || placeholder}</span>
          <I.chevronDown size={14} color="var(--c-text-muted)" aria-hidden="true" />
        </button>
        {label ? (
          <button
            type="button"
            aria-label="Effacer la date"
            onClick={() => {
              onChange('')
            }}
            style={{
              width: 36,
              height: 36,
              flexShrink: 0,
              borderRadius: 10,
              border: '1px solid var(--c-border)',
              background: 'var(--c-surface)',
              color: 'var(--c-text-muted)',
              display: 'grid',
              placeItems: 'center',
              cursor: 'pointer',
            }}
          >
            <I.close size={14} />
          </button>
        ) : null}
      </div>

      {open ? (
        <div
          role="dialog"
          aria-label="Choisir une date"
          className="surface"
          style={{
            position: 'absolute',
            zIndex: 30,
            top: 'calc(100% + 6px)',
            left: 0,
            right: 0,
            padding: 12,
            boxShadow: 'var(--sh-2)',
            borderRadius: 14,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8 }}>
            <button
              type="button"
              aria-label="Mois précédent"
              style={navBtn}
              onClick={() => {
                setViewMonth((m) => addMonths(m, -1))
              }}
            >
              <I.chevronLeft size={15} />
            </button>
            <div
              aria-live="polite"
              style={{
                flex: 1,
                textAlign: 'center',
                fontSize: 12.5,
                fontWeight: 600,
                textTransform: 'capitalize',
              }}
            >
              {monthLabel(viewMonth)}
            </div>
            <button
              type="button"
              aria-label="Mois suivant"
              style={navBtn}
              onClick={() => {
                setViewMonth((m) => addMonths(m, 1))
              }}
            >
              <I.chevronRight size={15} />
            </button>
          </div>

          <div
            ref={gridRef}
            role="grid"
            tabIndex={-1}
            aria-label={monthLabel(viewMonth)}
            onKeyDown={onGridKeyDown}
            style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: 2 }}
          >
            {WEEKDAYS.map((w) => (
              <div
                key={w}
                role="columnheader"
                style={{
                  textAlign: 'center',
                  fontSize: 9.5,
                  fontWeight: 600,
                  textTransform: 'uppercase',
                  letterSpacing: 0.06,
                  color: 'var(--c-text-muted)',
                  padding: '2px 0 6px',
                }}
              >
                {w}
              </div>
            ))}
            {weeks.flat().map((d, i) => {
              if (!d) {
                return <div key={`x${String(i)}`} aria-hidden="true" />
              }
              const selected = parsed.date ? sameDay(d, parsed.date) : false
              const isToday = sameDay(d, today)
              const disabled = !inRange(d)
              const focused = focusDay ? sameDay(d, focusDay) : false
              return (
                <button
                  key={d.toISOString()}
                  type="button"
                  data-focus={focused ? 'true' : undefined}
                  tabIndex={focused ? 0 : -1}
                  disabled={disabled}
                  aria-pressed={selected}
                  aria-label={formatValueFr(d)}
                  onClick={() => {
                    pick(d)
                  }}
                  style={{
                    height: 32,
                    borderRadius: 9,
                    border: isToday && !selected ? '1px solid var(--c-border)' : 'none',
                    background: selected ? 'var(--c-primary)' : 'transparent',
                    color: disabled ? 'var(--c-text-mute2)' : selected ? '#fff' : 'var(--c-text)',
                    fontFamily: 'inherit',
                    fontSize: 12.5,
                    fontWeight: selected ? 700 : 500,
                    cursor: disabled ? 'default' : 'pointer',
                  }}
                >
                  {d.getDate()}
                </button>
              )
            })}
          </div>

          {withTime ? (
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 8,
                marginTop: 10,
                paddingTop: 10,
                borderTop: '1px solid var(--c-border)',
              }}
            >
              <I.clock size={14} color="var(--c-text-muted)" aria-hidden="true" />
              <label
                htmlFor={id ? `${id}-time` : undefined}
                style={{ fontSize: 11.5, fontWeight: 600, flex: 1 }}
              >
                Heure
              </label>
              <input
                id={id ? `${id}-time` : undefined}
                className="input"
                type="time"
                value={parsed.time ?? '09:00'}
                disabled={!parsed.date}
                onChange={(e) => {
                  if (parsed.date && e.target.value) {
                    onChange(toValue(parsed.date, true, e.target.value))
                  }
                }}
                style={{ width: 110, WebkitAppearance: 'none', appearance: 'none' }}
              />
            </div>
          ) : null}

          <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: 10 }}>
            <button
              type="button"
              className="btn btn-secondary"
              style={{ height: 32, padding: '0 14px', fontSize: 11.5 }}
              onClick={() => {
                close()
              }}
            >
              Fermer
            </button>
          </div>
        </div>
      ) : null}
    </div>
  )
}
