'use client'

import { useActionState, useState } from 'react'
import { useFormStatus } from 'react-dom'
import Link from 'next/link'
import { ArrowRight, Loader2, Save, TriangleAlert, X } from 'lucide-react'

import { Field } from '@/components/ui/field'
import { StickyBar } from '@/components/shell/c-section'
import type { ParoisseLite } from '@/lib/data/get-paroisses'

import { createEvenementAction } from './actions'
import { initialCreateEvenementState, type CreateEvenementState } from './state'

type Props = {
  paroisses: ParoisseLite[]
  canPublishDirect: boolean
}

const CATEGORIES = [
  { value: 'messe', label: 'Messe' },
  { value: 'messe-speciale', label: 'Messe spéciale' },
  { value: 'catechese', label: 'Catéchèse' },
  { value: 'reunion', label: 'Réunion' },
  { value: 'kermesse', label: 'Kermesse' },
  { value: 'pelerinage', label: 'Pèlerinage' },
  { value: 'concert', label: 'Concert' },
  { value: 'formation', label: 'Formation' },
  { value: 'adoration', label: 'Adoration' },
  { value: 'autre', label: 'Autre' },
]

function SubmitButtons({
  intent,
  setIntent,
  canPublishDirect,
}: {
  intent: 'draft' | 'publish'
  setIntent: (v: 'draft' | 'publish') => void
  canPublishDirect: boolean
}) {
  const { pending } = useFormStatus()
  const publishLabel = canPublishDirect ? "Publier l'événement" : 'Enregistrer brouillon'
  return (
    <>
      <input type="hidden" name="intent" value={intent} />
      <button
        type="submit"
        className="btn btn-secondary"
        style={{ padding: '0 16px', opacity: pending ? 0.7 : 1 }}
        disabled={pending}
        onClick={() => setIntent('draft')}
      >
        {pending && intent === 'draft' ? (
          <Loader2 size={14} className="animate-spin" />
        ) : (
          <Save size={14} />
        )}
        Brouillon
      </button>
      <button
        type="submit"
        className="btn btn-primary"
        style={{ flex: 1, opacity: pending ? 0.7 : 1 }}
        disabled={pending}
        onClick={() => setIntent(canPublishDirect ? 'publish' : 'draft')}
      >
        {pending && intent === 'publish' ? (
          <>
            <Loader2 size={14} className="animate-spin" /> Enregistrement…
          </>
        ) : (
          <>
            {publishLabel} <ArrowRight size={14} />
          </>
        )}
      </button>
    </>
  )
}

export function EvenementCreateForm({ paroisses, canPublishDirect }: Props) {
  const [state, formAction] = useActionState<CreateEvenementState, FormData>(
    createEvenementAction,
    initialCreateEvenementState,
  )
  const [intent, setIntent] = useState<'draft' | 'publish'>('draft')
  const [selectedParoisses, setSelectedParoisses] = useState<number[]>(
    paroisses.length > 0 ? [paroisses[0]!.id] : [],
  )

  const toggleParoisse = (id: number) => {
    setSelectedParoisses((prev) =>
      prev.includes(id) ? prev.filter((p) => p !== id) : [...prev, id],
    )
  }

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
          href="/contenu/evenements"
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
            Nouvel événement
          </div>
          <div style={{ fontSize: 10.5, color: 'var(--c-text-muted)' }}>
            Renseignez les infos clés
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

          <Field label="Type" required error={state.fieldErrors.categorie}>
            <select
              name="categorie"
              className="input"
              required
              defaultValue={state.values.categorie || 'reunion'}
              style={{ height: 44 }}
            >
              {CATEGORIES.map((c) => (
                <option key={c.value} value={c.value}>
                  {c.label}
                </option>
              ))}
            </select>
          </Field>

          <Field label="Titre" required error={state.fieldErrors.titre}>
            <input
              name="titre"
              className="input"
              required
              minLength={3}
              maxLength={120}
              defaultValue={state.values.titre}
              placeholder="Ex : Retraite de Pentecôte"
            />
          </Field>

          <Field label="Description">
            <textarea
              name="description"
              className="textarea"
              defaultValue={state.values.description}
              placeholder="Quelques lignes pour décrire l'événement"
            />
          </Field>

          <Field label="Date · début" required error={state.fieldErrors.dateDebut}>
            <input
              name="dateDebut"
              type="datetime-local"
              className="input"
              required
              defaultValue={state.values.dateDebut}
            />
          </Field>

          <Field label="Date · fin" hint="Optionnel" error={state.fieldErrors.dateFin}>
            <input
              name="dateFin"
              type="datetime-local"
              className="input"
              defaultValue={state.values.dateFin}
            />
          </Field>

          <Field label="Lieu" hint="Optionnel" error={state.fieldErrors.lieu}>
            <input
              name="lieu"
              className="input"
              maxLength={200}
              defaultValue={state.values.lieu}
              placeholder="Ex : Église Saint-Pierre, Nîmes"
            />
          </Field>

          <Field label="Paroisse(s)" required error={state.fieldErrors.paroisseIds}>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
              {paroisses.map((p) => {
                const selected = selectedParoisses.includes(p.id)
                return (
                  <label
                    key={p.id}
                    className={selected ? 'chip dark' : 'chip outline'}
                    style={{ cursor: 'pointer', userSelect: 'none' }}
                  >
                    <input
                      type="checkbox"
                      name="paroisseIds"
                      value={p.id}
                      checked={selected}
                      onChange={() => toggleParoisse(p.id)}
                      style={{ display: 'none' }}
                    />
                    <span
                      style={{
                        width: 6,
                        height: 6,
                        borderRadius: 999,
                        background: p.couleur,
                        display: 'inline-block',
                        marginRight: 4,
                      }}
                    />
                    {p.nomCourt}
                  </label>
                )
              })}
            </div>
          </Field>

          {!canPublishDirect && (
            <div
              className="surface-sage"
              style={{
                padding: 12,
                marginTop: 8,
                fontSize: 11,
                color: 'var(--c-secondary)',
                lineHeight: 1.45,
              }}
            >
              <strong style={{ color: 'var(--c-primary)' }}>Brouillon uniquement</strong> · seul un
              prêtre ou un administrateur peut publier directement un événement. Vous pouvez
              enregistrer un brouillon, il sera relu.
            </div>
          )}
        </div>
      </main>

      <StickyBar
        left={null}
        right={
          <SubmitButtons
            intent={intent}
            setIntent={setIntent}
            canPublishDirect={canPublishDirect}
          />
        }
      />
    </form>
  )
}
