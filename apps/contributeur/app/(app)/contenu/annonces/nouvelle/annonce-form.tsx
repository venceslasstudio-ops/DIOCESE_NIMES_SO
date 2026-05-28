'use client'

import { useActionState, useState } from 'react'
import { useFormStatus } from 'react-dom'
import Link from 'next/link'
import { ArrowRight, Loader2, Save, TriangleAlert, X } from 'lucide-react'

import { Field } from '@/components/ui/field'
import { StickyBar } from '@/components/shell/c-section'
import type { ParoisseLite } from '@/lib/data/get-paroisses'

import { createAnnonceAction } from './actions'
import { initialCreateAnnonceState, type CreateAnnonceState } from './state'

type Props = {
  paroisses: ParoisseLite[]
  /** True si user.role est `pretre` ou `super` — change le label du bouton publish. */
  canPublishDirect: boolean
  /** ID paroisse par défaut (1ère du contributeur, ou 1ère paroisse pour admin). */
  defaultParoisseId: number | null
}

const CATEGORIES: { value: string; label: string }[] = [
  { value: 'annonce', label: 'Annonce' },
  { value: 'evenement', label: 'Événement' },
  { value: 'besoin', label: "Besoin d'aide" },
  { value: 'offre', label: 'Offre de service' },
  { value: 'urgence', label: 'Urgence' },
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
  const publishLabel = canPublishDirect ? 'Annoncer aux paroissiens' : 'Envoyer en modération'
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
        onClick={() => setIntent('publish')}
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

export function AnnonceCreateForm({ paroisses, canPublishDirect, defaultParoisseId }: Props) {
  const [state, formAction] = useActionState<CreateAnnonceState, FormData>(
    createAnnonceAction,
    initialCreateAnnonceState,
  )
  const [intent, setIntent] = useState<'draft' | 'publish'>('draft')

  const initialParoisse =
    state.values.paroisseId !== ''
      ? Number(state.values.paroisseId)
      : (defaultParoisseId ?? paroisses[0]?.id ?? null)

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
          href="/contenu/annonces"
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
            Nouvelle annonce
          </div>
          <div style={{ fontSize: 10.5, color: 'var(--c-text-muted)' }}>
            Brouillon manuel · sauvegarde au clic
          </div>
        </div>
      </div>

      <main className="contrib-scroll has-sticky">
        <div style={{ padding: '4px 16px 6px' }}>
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

          <Field label="Titre" required hint="3 à 120 caractères" error={state.fieldErrors.titre}>
            <input
              name="titre"
              className="input"
              required
              minLength={3}
              maxLength={120}
              defaultValue={state.values.titre}
              style={{
                height: 52,
                fontFamily: 'var(--ff-display)',
                fontSize: 17,
                fontWeight: 500,
                borderRadius: 12,
              }}
              placeholder="Ex : Veillée de Pentecôte"
            />
          </Field>

          <Field
            label="Contenu"
            required
            hint="Texte brut, un paragraphe par ligne"
            error={state.fieldErrors.contenu}
          >
            <textarea
              name="contenu"
              className="textarea"
              required
              minLength={1}
              maxLength={20_000}
              defaultValue={state.values.contenu}
              style={{ minHeight: 160 }}
              placeholder="Chers paroissiens, …"
            />
          </Field>

          <Field label="Paroisse concernée" required error={state.fieldErrors.paroisseId}>
            <select
              name="paroisseId"
              className="input"
              required
              defaultValue={initialParoisse ?? ''}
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

          <Field label="Catégorie" required error={state.fieldErrors.categorie}>
            <select
              name="categorie"
              className="input"
              required
              defaultValue={state.values.categorie || 'annonce'}
              style={{ height: 44 }}
            >
              {CATEGORIES.map((c) => (
                <option key={c.value} value={c.value}>
                  {c.label}
                </option>
              ))}
            </select>
          </Field>

          <div
            className="surface-sage"
            style={{
              padding: 12,
              marginTop: 8,
              display: 'flex',
              gap: 10,
              alignItems: 'flex-start',
            }}
          >
            <div style={{ flex: 1, fontSize: 11, color: 'var(--c-secondary)', lineHeight: 1.45 }}>
              <strong style={{ color: 'var(--c-primary)' }}>
                {canPublishDirect ? 'Publication directe' : 'Envoi en modération'}
              </strong>
              {canPublishDirect
                ? ' · vos annonces sont publiées immédiatement.'
                : ' · vos annonces sont relues par un prêtre ou un modérateur avant publication.'}
            </div>
          </div>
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
