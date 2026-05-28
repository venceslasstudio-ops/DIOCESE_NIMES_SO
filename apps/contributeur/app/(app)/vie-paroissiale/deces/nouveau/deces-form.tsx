'use client'

import { useActionState } from 'react'
import { useFormStatus } from 'react-dom'
import Link from 'next/link'
import { Calendar, Loader2, Mail, Send, TriangleAlert, X } from 'lucide-react'

import { Field } from '@/components/ui/field'
import { Toggle } from '@/components/ui/toggle'
import { StickyBar } from '@/components/shell/c-section'
import type { ParoisseLite } from '@/lib/data/get-paroisses'

import { createDecesAction } from './actions'
import { initialCreateDecesState, type CreateDecesState } from './state'

type Props = {
  paroisses: ParoisseLite[]
  defaultParoisseId: number | null
}

function SubmitButton() {
  const { pending } = useFormStatus()
  return (
    <button
      type="submit"
      className="btn btn-primary"
      style={{ flex: 1, opacity: pending ? 0.7 : 1 }}
      disabled={pending}
    >
      {pending ? (
        <>
          <Loader2 size={14} className="animate-spin" /> Enregistrement…
        </>
      ) : (
        <>
          <Send size={14} /> Enregistrer le brouillon
        </>
      )}
    </button>
  )
}

export function DecesCreateForm({ paroisses, defaultParoisseId }: Props) {
  const [state, formAction] = useActionState<CreateDecesState, FormData>(
    createDecesAction,
    initialCreateDecesState,
  )

  const initialParoisse =
    state.values.paroisseId !== ''
      ? Number(state.values.paroisseId)
      : (defaultParoisseId ?? paroisses[0]?.id ?? '')

  return (
    <form action={formAction} noValidate>
      <div
        style={{
          padding: '8px 14px 8px',
          display: 'flex',
          alignItems: 'center',
          gap: 10,
        }}
      >
        <Link
          href="/vie-paroissiale/deces"
          aria-label="Fermer"
          style={{
            width: 36,
            height: 36,
            borderRadius: 12,
            background: 'var(--c-surface)',
            border: '1px solid var(--c-border)',
            display: 'grid',
            placeItems: 'center',
            color: 'var(--c-primary)',
            flexShrink: 0,
          }}
        >
          <X size={18} />
        </Link>
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ fontFamily: 'var(--ff-display)', fontSize: 16, fontWeight: 500 }}>
            Annonce de décès
          </div>
          <div style={{ fontSize: 10.5, color: 'var(--c-text-muted)' }}>
            Discret · famille avant publication
          </div>
        </div>
      </div>

      <main className="contrib-scroll has-sticky">
        <div style={{ padding: '4px 16px' }}>
          {state.error && (
            <div
              className="surface"
              style={{
                marginBottom: 14,
                padding: 12,
                borderLeft: '3px solid var(--c-warning)',
                display: 'flex',
                gap: 10,
                alignItems: 'flex-start',
                background: 'var(--c-warning-bg)',
              }}
              role="alert"
            >
              <TriangleAlert size={14} color="var(--c-warning)" />
              <div style={{ fontSize: 12, color: 'var(--c-warning)', lineHeight: 1.45 }}>
                {state.error}
              </div>
            </div>
          )}

          <Field label="Nom complet du défunt" required error={state.fieldErrors.nomPrincipal}>
            <input
              name="nomPrincipal"
              className="input"
              required
              minLength={2}
              maxLength={100}
              defaultValue={state.values.nomPrincipal}
              style={{
                fontFamily: 'var(--ff-display)',
                fontSize: 17,
                fontWeight: 500,
              }}
              placeholder="Prénom Nom"
            />
          </Field>

          <Field label="Date du décès" required error={state.fieldErrors.dateEvenement}>
            <input
              name="dateEvenement"
              type="date"
              className="input"
              required
              defaultValue={state.values.dateEvenement}
            />
          </Field>

          <Field label="Paroisse" required error={state.fieldErrors.paroisseId}>
            <select
              name="paroisseId"
              className="input"
              required
              defaultValue={initialParoisse}
              style={{ height: 44 }}
            >
              <option value="" disabled>
                Choisir une paroisse…
              </option>
              {paroisses.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.nom}
                </option>
              ))}
            </select>
          </Field>

          <Field label="Hommage" hint="Quelques mots de la famille ou du curé">
            <textarea
              name="description"
              className="textarea"
              defaultValue={state.values.description}
              style={{ minHeight: 100 }}
              placeholder="Quelques lignes pour honorer la mémoire du défunt…"
            />
          </Field>

          {/* Confidentialité RGPD */}
          <div className="micro" style={{ color: 'var(--c-text-muted)', margin: '14px 0 8px' }}>
            ⚠ Consentements RGPD
          </div>

          <label
            style={{
              display: 'flex',
              gap: 10,
              padding: '12px 14px',
              background: 'var(--c-surface)',
              border: '1px solid var(--c-border)',
              borderRadius: 12,
              cursor: 'pointer',
              marginBottom: 8,
            }}
          >
            <input
              type="checkbox"
              name="consentementPublication"
              defaultChecked={state.values.consentementPublication}
              style={{ marginTop: 2 }}
            />
            <div style={{ flex: 1 }}>
              <div style={{ fontSize: 12.5, fontWeight: 600 }}>
                Accord pour publication publique
              </div>
              <div style={{ fontSize: 10.5, color: 'var(--c-text-muted)', marginTop: 2 }}>
                Sans cet accord, seul le prénom et l&apos;initiale du nom seront affichés.
              </div>
            </div>
          </label>

          <label
            style={{
              display: 'flex',
              gap: 10,
              padding: '12px 14px',
              background: 'var(--c-surface)',
              border: '1px solid var(--c-border)',
              borderRadius: 12,
              cursor: 'pointer',
            }}
          >
            <input
              type="checkbox"
              name="consentementPhoto"
              defaultChecked={state.values.consentementPhoto}
              style={{ marginTop: 2 }}
            />
            <div style={{ flex: 1 }}>
              <div style={{ fontSize: 12.5, fontWeight: 600 }}>
                Accord famille pour afficher la photo
              </div>
              <div style={{ fontSize: 10.5, color: 'var(--c-text-muted)', marginTop: 2 }}>
                Sans accord, la photo ne sera jamais visible publiquement.
              </div>
            </div>
          </label>

          <div
            className="surface-sage"
            style={{
              padding: 12,
              marginTop: 14,
              fontSize: 11,
              color: 'var(--c-secondary)',
              lineHeight: 1.45,
            }}
          >
            <strong style={{ color: 'var(--c-primary)' }}>Brouillon</strong> · cette annonce sera
            enregistrée en brouillon. Un prêtre la publiera après vérification avec la famille.
          </div>
        </div>
      </main>

      <StickyBar left={null} right={<SubmitButton />} />
    </form>
  )
}
