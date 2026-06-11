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

  const submit = (mode: 'draft' | 'publish') => {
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

      {globalError ? (
        <div
          role="alert"
          style={{
            position: 'absolute',
            left: 14,
            right: 14,
            bottom: 92,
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
            onClick={() => {
              submit('draft')
            }}
          >
            Enregistrer le brouillon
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
