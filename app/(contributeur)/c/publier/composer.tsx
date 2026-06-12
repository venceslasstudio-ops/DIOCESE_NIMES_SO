'use client'

import Link from 'next/link'
import * as React from 'react'

import { publierContenu } from '@/app/actions/contributeur/publier'
import { I } from '@/components/contributeur/icons'
import { CFrame, type Role } from '@/components/contributeur/primitives'

import { TYPE_META, type ParoisseLite, type TypeContenu } from './config'
import { DEFAULTS, FIELDS, type FieldValue, type FormValues } from './fields'
import { FieldInput } from './composer-fields'
import { HomelieIndisponible } from './homelie-indisponible'
import { PreviewCard } from './preview-card'

interface ComposerProps {
  type: TypeContenu
  role: Role
  paroisses: ParoisseLite[]
  /** Query string à préserver en dev (`?role=…`) pour les liens internes. */
  roleQS: string
}

export const Composer: React.FC<ComposerProps> = ({ type, role, paroisses, roleQS }) => {
  const meta = TYPE_META[type]
  const [values, setValues] = React.useState<FormValues>(() => ({ ...DEFAULTS[type] }))
  const [view, setView] = React.useState<'edit' | 'preview'>('edit')
  const [errors, setErrors] = React.useState<Record<string, string>>({})
  const [globalError, setGlobalError] = React.useState<string | null>(null)
  const [pending, startTransition] = React.useTransition()
  const scrollRef = React.useRef<HTMLDivElement>(null)

  // Programmation de publication — annonces/événements, rôles à publication
  // directe uniquement (le contributeur passe par la relecture).
  const peutProgrammer =
    (role === 'pretre' || role === 'super') && (type === 'annonce' || type === 'evenement')
  const [scheduleOpen, setScheduleOpen] = React.useState(false)
  const [scheduleDate, setScheduleDate] = React.useState('')
  const [scheduleError, setScheduleError] = React.useState<string | null>(null)

  const enReview = role === 'contributeur' && meta.reviewPourContributeur
  const avecBrouillon = type !== 'mission'
  const visibleFields = FIELDS[type].filter((f) => !f.showIf || f.showIf(values))

  if (type === 'homelie') {
    return <HomelieIndisponible role={role} roleQS={roleQS} />
  }

  const onChange = (name: string, value: FieldValue) => {
    setValues((v) => ({ ...v, [name]: value }))
    setErrors((e) => {
      if (!(name in e)) return e
      const { [name]: _gone, ...rest } = e
      return rest
    })
  }

  const validate = (): Record<string, string> => {
    const errs: Record<string, string> = {}
    for (const f of visibleFields) {
      if (!f.required) continue
      const v = values[f.name]
      const vide = Array.isArray(v) ? v.length === 0 : !(typeof v === 'string' && v.trim())
      if (vide) {
        errs[f.name] =
          f.kind === 'paroisse'
            ? 'Choisissez une paroisse.'
            : f.kind === 'chips'
              ? 'Choisissez une option.'
              : 'Ce champ est requis.'
      }
    }
    return errs
  }

  /** Valeur min du datetime-local : maintenant + 5 min, en heure locale. */
  const minScheduleValue = () => {
    const d = new Date(Date.now() + 5 * 60 * 1000)
    const pad = (n: number) => String(n).padStart(2, '0')
    return `${String(d.getFullYear())}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`
  }

  const submit = (mode: 'draft' | 'publish' | 'schedule') => {
    if (mode === 'schedule') {
      // Validation client : date requise et strictement dans le futur.
      if (!scheduleDate) {
        setScheduleError('Choisissez une date et une heure de publication.')
        return
      }
      const d = new Date(scheduleDate)
      if (Number.isNaN(d.getTime()) || d.getTime() <= Date.now()) {
        setScheduleError('La date de publication doit être dans le futur.')
        return
      }
      setScheduleError(null)
    }
    const errs = validate()
    if (Object.keys(errs).length > 0) {
      setErrors(errs)
      setView('edit')
      setGlobalError('Quelques champs demandent encore votre attention.')
      scrollRef.current?.scrollTo({ top: 0, behavior: 'smooth' })
      return
    }
    setGlobalError(null)
    const fd = new FormData()
    fd.set('mode', mode)
    if (mode === 'schedule') fd.set('datePublicationProgrammee', scheduleDate)
    for (const f of visibleFields) {
      const v = values[f.name]
      if (Array.isArray(v)) {
        v.forEach((item) => {
          fd.append(f.name, item)
        })
      } else if (typeof v === 'boolean') fd.set(f.name, v ? 'true' : 'false')
      else if (typeof v === 'string' && v.trim()) fd.set(f.name, v)
    }
    startTransition(async () => {
      const res = await publierContenu(type, fd)
      if (!res.ok) setGlobalError(res.error)
    })
  }

  const segBtn = (active: boolean): React.CSSProperties => ({
    height: 30,
    padding: '0 13px',
    borderRadius: 9999,
    border: 'none',
    fontFamily: 'inherit',
    fontSize: 11.5,
    fontWeight: 600,
    cursor: 'pointer',
    background: active ? 'var(--c-primary)' : 'transparent',
    color: active ? '#fff' : 'var(--c-text-muted)',
    transition: 'background 150ms ease, color 150ms ease',
  })

  return (
    <CFrame>
      <div className="c-topbar" style={{ gap: 10 }}>
        <Link
          href={`/c/publier${roleQS}`}
          aria-label="Revenir au choix du type"
          style={{
            width: 36,
            height: 36,
            borderRadius: 12,
            border: '1px solid var(--c-border)',
            background: 'var(--c-surface)',
            display: 'grid',
            placeItems: 'center',
            color: 'var(--c-text)',
            textDecoration: 'none',
            flexShrink: 0,
          }}
        >
          <I.chevronLeft size={18} />
        </Link>
        <h1
          style={{
            flex: 1,
            minWidth: 0,
            margin: 0,
            fontFamily: 'var(--ff-display)',
            fontSize: 17,
            fontWeight: 600,
            letterSpacing: '-0.02em',
            whiteSpace: 'nowrap',
            overflow: 'hidden',
            textOverflow: 'ellipsis',
          }}
        >
          {meta.composerTitle}
        </h1>
        <div
          style={{
            display: 'flex',
            gap: 2,
            padding: 3,
            borderRadius: 9999,
            background: 'var(--c-bg-2)',
            flexShrink: 0,
          }}
          role="group"
          aria-label="Basculer entre rédaction et aperçu"
        >
          <button
            type="button"
            style={segBtn(view === 'edit')}
            aria-pressed={view === 'edit'}
            onClick={() => {
              setView('edit')
            }}
          >
            Rédiger
          </button>
          <button
            type="button"
            style={segBtn(view === 'preview')}
            aria-pressed={view === 'preview'}
            onClick={() => {
              setView('preview')
            }}
          >
            Aperçu
          </button>
        </div>
      </div>

      <div className="c-scroll" ref={scrollRef}>
        {view === 'edit' ? (
          <div style={{ padding: '14px 16px 4px' }}>
            {visibleFields.map((f) => (
              <FieldInput
                key={f.name}
                def={f}
                values={values}
                paroisses={paroisses}
                error={errors[f.name]}
                onChange={onChange}
              />
            ))}
            {enReview ? (
              <div
                className="surface-cream"
                style={{ padding: 12, display: 'flex', gap: 10, alignItems: 'flex-start' }}
              >
                <I.eye size={15} color="var(--c-text-muted)" style={{ marginTop: 1 }} />
                <p
                  style={{
                    margin: 0,
                    fontSize: 12,
                    lineHeight: 1.5,
                    color: 'var(--c-text-muted)',
                  }}
                >
                  Merci pour votre contribution. Un prêtre ou un modérateur relira votre contenu
                  avant sa publication.
                </p>
              </div>
            ) : null}
          </div>
        ) : (
          <PreviewCard type={type} values={values} paroisses={paroisses} />
        )}
      </div>

      {scheduleOpen ? (
        <div
          className="surface"
          role="group"
          aria-label="Programmer la publication"
          style={{
            position: 'absolute',
            left: 14,
            right: 14,
            bottom: 92,
            zIndex: 24,
            padding: 14,
            display: 'flex',
            flexDirection: 'column',
            gap: 10,
            boxShadow: 'var(--sh-2)',
          }}
        >
          <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
            <I.clock size={15} color="var(--c-text-muted)" />
            <p style={{ margin: 0, fontSize: 13, fontWeight: 600 }}>Programmer la publication</p>
          </div>
          <label
            htmlFor="composer-schedule-date"
            style={{ fontSize: 11.5, color: 'var(--c-text-muted)' }}
          >
            Date et heure de parution (la publication sera automatique)
          </label>
          <input
            id="composer-schedule-date"
            className="input"
            type="datetime-local"
            min={minScheduleValue()}
            value={scheduleDate}
            aria-invalid={scheduleError ? true : undefined}
            onChange={(e) => {
              setScheduleDate(e.target.value)
              setScheduleError(null)
            }}
            style={{ WebkitAppearance: 'none', appearance: 'none' }}
          />
          {scheduleError ? (
            <p role="alert" style={{ margin: 0, fontSize: 12, color: 'var(--c-warning)' }}>
              {scheduleError}
            </p>
          ) : null}
          <div style={{ display: 'flex', gap: 8 }}>
            <button
              type="button"
              className="btn btn-secondary"
              style={{ padding: '0 14px' }}
              disabled={pending}
              onClick={() => {
                setScheduleOpen(false)
                setScheduleError(null)
              }}
            >
              Annuler
            </button>
            <button
              type="button"
              className="btn btn-primary"
              style={{ flex: 1 }}
              disabled={pending}
              onClick={() => {
                submit('schedule')
              }}
            >
              {pending ? 'Envoi en cours…' : 'Programmer'}
            </button>
          </div>
        </div>
      ) : null}

      {globalError ? (
        <div
          role="alert"
          style={{
            position: 'absolute',
            left: 14,
            right: 14,
            bottom: scheduleOpen ? 310 : 92,
            zIndex: 23,
            display: 'flex',
            gap: 9,
            alignItems: 'flex-start',
            padding: '11px 13px',
            borderRadius: 12,
            background: 'var(--c-warning-bg)',
            border: '1px solid rgba(153, 27, 27, 0.18)',
            color: 'var(--c-warning)',
            fontSize: 12.5,
            lineHeight: 1.45,
            boxShadow: 'var(--sh-2)',
          }}
        >
          <I.warning size={15} style={{ marginTop: 1 }} />
          <span style={{ flex: 1 }}>{globalError}</span>
        </div>
      ) : null}

      <div className="c-sticky-bar">
        {avecBrouillon ? (
          <button
            type="button"
            className="btn btn-secondary"
            style={{ padding: '0 14px' }}
            disabled={pending}
            aria-label="Enregistrer le brouillon"
            onClick={() => {
              submit('draft')
            }}
          >
            {peutProgrammer ? 'Brouillon' : 'Enregistrer le brouillon'}
          </button>
        ) : null}
        {peutProgrammer ? (
          <button
            type="button"
            className="btn btn-secondary"
            style={{ padding: '0 12px', gap: 6 }}
            disabled={pending}
            aria-expanded={scheduleOpen}
            aria-label="Programmer la publication à une date choisie"
            onClick={() => {
              setScheduleOpen((o) => !o)
              setScheduleError(null)
            }}
          >
            <I.clock size={15} />
            Programmer
          </button>
        ) : null}
        <button
          type="button"
          className="btn btn-primary"
          style={{ flex: 1 }}
          disabled={pending}
          onClick={() => {
            submit('publish')
          }}
        >
          {pending ? 'Envoi en cours…' : enReview ? 'Soumettre' : 'Publier'}
        </button>
      </div>
    </CFrame>
  )
}
