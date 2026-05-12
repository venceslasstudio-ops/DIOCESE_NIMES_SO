'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { useForm } from 'react-hook-form'
import { trackEvent } from '@/lib/analytics/plausible'
import { zodResolver } from '@hookform/resolvers/zod'

import { verificationRequestSchema } from '@/lib/verification/schema'

interface RequestFormProps {
  paroisses: { id: number; nom: string }[]
  defaultParoisseId: number | null
  defaultNom: string
}

export function RequestForm({ paroisses, defaultParoisseId, defaultNom }: RequestFormProps) {
  const router = useRouter()
  const [globalError, setGlobalError] = useState<string | null>(null)
  const [isSubmitting, setIsSubmitting] = useState(false)

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(verificationRequestSchema),
    defaultValues: {
      paroisseId: defaultParoisseId ?? undefined,
      nomComplet: defaultNom,
      commentOnMeConnait: '',
      charteAcceptee: false,
      source: 'profil' as const,
    },
  })

  return (
    <form
      onSubmit={(e) => {
        void handleSubmit(async (data) => {
          setIsSubmitting(true)
          setGlobalError(null)
          try {
            const res = await fetch('/api/verification/request', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify(data),
            })
            const result = await (res.json() as Promise<{ error?: string }>).catch(() => ({
              error: 'Erreur réseau',
            }))
            if (!res.ok) {
              setGlobalError(result.error ?? 'Une erreur est survenue.')
              return
            }
            trackEvent('Verification Requested')
            router.push('/parametres/verification')
            router.refresh()
          } catch {
            setGlobalError('Erreur réseau. Réessayez.')
          } finally {
            setIsSubmitting(false)
          }
        })(e)
      }}
      className="space-y-6"
      aria-label="Formulaire de demande de vérification"
    >
      {globalError ? (
        <div
          role="alert"
          aria-live="polite"
          className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
        >
          {globalError}
        </div>
      ) : null}

      <div>
        <label
          htmlFor="paroisseId"
          className="mb-1 block text-sm font-medium text-[var(--color-text-primary)]"
        >
          Paroisse fréquentée <span aria-hidden="true">*</span>
        </label>
        <select
          id="paroisseId"
          {...register('paroisseId', { setValueAs: (v) => (v === '' ? undefined : Number(v)) })}
          defaultValue={defaultParoisseId ?? ''}
          aria-required="true"
          aria-invalid={errors.paroisseId ? 'true' : 'false'}
          aria-describedby={errors.paroisseId ? 'error-paroisseId' : undefined}
          className="w-full rounded-lg border border-[var(--color-border)]/40 bg-[var(--color-surface)] px-3 py-2 text-sm text-[var(--color-text-primary)] outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)]"
        >
          <option value="">— Choisir une paroisse —</option>
          {paroisses.map((p) => (
            <option key={p.id} value={p.id}>
              {p.nom}
            </option>
          ))}
        </select>
        {errors.paroisseId ? (
          <p id="error-paroisseId" className="mt-1 text-xs text-red-500">
            {errors.paroisseId.message}
          </p>
        ) : null}
      </div>

      <div>
        <label
          htmlFor="nomComplet"
          className="mb-1 block text-sm font-medium text-[var(--color-text-primary)]"
        >
          Nom complet <span aria-hidden="true">*</span>
        </label>
        <input
          id="nomComplet"
          type="text"
          {...register('nomComplet')}
          maxLength={80}
          aria-required="true"
          aria-invalid={errors.nomComplet ? 'true' : 'false'}
          aria-describedby={errors.nomComplet ? 'error-nomComplet' : undefined}
          className="w-full rounded-lg border border-[var(--color-border)]/40 bg-[var(--color-surface)] px-3 py-2 text-sm text-[var(--color-text-primary)] outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)]"
        />
        {errors.nomComplet ? (
          <p id="error-nomComplet" className="mt-1 text-xs text-red-500">
            {errors.nomComplet.message}
          </p>
        ) : null}
      </div>

      <div>
        <label
          htmlFor="commentOnMeConnait"
          className="mb-1 block text-sm font-medium text-[var(--color-text-primary)]"
        >
          Comment on me connaît à la paroisse{' '}
          <span className="text-xs text-[var(--color-text-primary)]/50">(optionnel)</span>
        </label>
        <textarea
          id="commentOnMeConnait"
          {...register('commentOnMeConnait')}
          rows={3}
          maxLength={300}
          placeholder="Par exemple : 'je vais à la messe du dimanche à 10h à Bethléem depuis 2 ans', 'je connais le père X', 'je participe au groupe de scouts'..."
          aria-describedby="helper-comment"
          className="w-full rounded-lg border border-[var(--color-border)]/40 bg-[var(--color-surface)] px-3 py-2 text-sm text-[var(--color-text-primary)] outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)]"
        />
        <p id="helper-comment" className="mt-1 text-xs text-[var(--color-text-primary)]/50">
          Cette information aide le modérateur à t&apos;identifier.
        </p>
        {errors.commentOnMeConnait ? (
          <p id="error-commentOnMeConnait" className="mt-1 text-xs text-red-500">
            {errors.commentOnMeConnait.message}
          </p>
        ) : null}
      </div>

      <div className="flex items-start gap-3">
        <input
          id="charteAcceptee"
          type="checkbox"
          {...register('charteAcceptee')}
          aria-required="true"
          aria-invalid={errors.charteAcceptee ? 'true' : 'false'}
          aria-describedby={errors.charteAcceptee ? 'error-charteAcceptee' : 'helper-charte'}
          className="mt-0.5 h-4 w-4 rounded border-[var(--color-border)] text-[var(--color-primary)]"
        />
        <div>
          <label htmlFor="charteAcceptee" className="text-sm text-[var(--color-text-primary)]">
            J&apos;accepte de respecter la{' '}
            <a
              href="/legal/charte-communautaire"
              target="_blank"
              rel="noopener noreferrer"
              className="text-[var(--color-primary)] underline"
            >
              charte communautaire
            </a>{' '}
            : courtoisie, respect, pas de prosélytisme agressif, pas de débat politique.
          </label>
          {errors.charteAcceptee ? (
            <p id="error-charteAcceptee" className="mt-1 text-xs text-red-500">
              {errors.charteAcceptee.message}
            </p>
          ) : null}
          <p id="helper-charte" className="sr-only">
            Acceptation obligatoire de la charte communautaire.
          </p>
        </div>
      </div>

      <div className="flex items-center gap-3 pt-2">
        <button
          type="submit"
          disabled={isSubmitting}
          className="inline-flex items-center rounded-lg bg-[var(--color-primary)] px-4 py-2 text-sm font-medium text-[var(--color-background)] disabled:opacity-50"
        >
          {isSubmitting ? 'Envoi en cours…' : 'Envoyer ma demande'}
        </button>
        <button
          type="button"
          onClick={() => {
            router.push('/parametres/verification')
          }}
          className="text-sm text-[var(--color-text-primary)]/70 hover:text-[var(--color-text-primary)]"
        >
          Annuler
        </button>
      </div>
    </form>
  )
}
