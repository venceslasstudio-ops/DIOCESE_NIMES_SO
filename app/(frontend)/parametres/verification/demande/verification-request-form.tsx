'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'

import { verificationRequestSchema } from '@/lib/verification/schema'
import { trackEvent } from '@/lib/analytics/plausible'

interface VerificationRequestFormProps {
  paroisses: { id: number; nom: string }[]
  defaultParoisseId: number | null
  defaultNom: string
}

/** Maps paroisse nom → CSS variable couleur */
const PAROISSE_COLOR_MAP: Record<string, string> = {
  Bethléem: 'var(--p-bethleem)',
  'Notre-Dame des Enfants': 'var(--p-nde)',
  Caissargues: 'var(--p-caissargues)',
  'Saint-Pierre': 'var(--p-stpierre)',
  'Saint-Césaire': 'var(--p-stcesaire)',
}

function getParoisseCouleur(nom: string | null | undefined): string {
  if (!nom) return 'var(--c-secondary)'
  return PAROISSE_COLOR_MAP[nom] ?? 'var(--c-secondary)'
}

export function VerificationRequestForm({
  paroisses,
  defaultParoisseId,
  defaultNom,
}: VerificationRequestFormProps) {
  const router = useRouter()
  const [globalError, setGlobalError] = useState<string | null>(null)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [paroisseOpen, setParoisseOpen] = useState(false)

  const {
    register,
    watch,
    setValue,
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

  const currentParoisseId = watch('paroisseId')
  const selectedParoisse = paroisses.find((p) => p.id === currentParoisseId) ?? null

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
            const result = (await res.json().catch(() => ({
              error: 'Erreur réseau',
            }))) as { error?: string }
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
      aria-label="Formulaire de demande de vérification"
    >
      {globalError ? (
        <div
          role="alert"
          aria-live="polite"
          style={{
            marginTop: 12,
            borderRadius: 'var(--r-3)',
            border: '1px solid #fca5a5',
            background: '#fef2f2',
            padding: '12px 14px',
            fontSize: 13,
            color: '#b91c1c',
          }}
        >
          {globalError}
        </div>
      ) : null}

      {/* ── Form card ── */}
      <div className="card" style={{ marginTop: 12, padding: 14 }}>
        {/* Paroisse fréquentée */}
        {/* eslint-disable-next-line jsx-a11y/label-has-associated-control */}
        <label className="micro" id="paroisse-verif-label">
          Paroisse fréquentée
        </label>
        <div style={{ position: 'relative' }}>
          <button
            type="button"
            aria-labelledby="paroisse-verif-label"
            aria-haspopup="listbox"
            aria-expanded={paroisseOpen}
            onClick={() => {
              setParoisseOpen((v) => !v)
            }}
            style={{
              marginTop: 8,
              width: '100%',
              padding: '10px 12px',
              border: '1px solid var(--c-border)',
              borderRadius: 'var(--r-2)',
              display: 'flex',
              alignItems: 'center',
              gap: 8,
              background: 'transparent',
              cursor: 'pointer',
            }}
          >
            <span
              style={{
                width: 8,
                height: 8,
                borderRadius: '50%',
                background: getParoisseCouleur(selectedParoisse?.nom),
                flexShrink: 0,
              }}
            />
            <span style={{ fontSize: 14, flex: 1, textAlign: 'left', color: 'var(--c-text)' }}>
              {selectedParoisse?.nom ?? '— Choisir une paroisse —'}
            </span>
            <svg
              width={14}
              height={14}
              viewBox="0 0 24 24"
              fill="none"
              stroke="var(--c-text-muted)"
              strokeWidth={1.6}
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="m6 9 6 6 6-6" />
            </svg>
          </button>

          {paroisseOpen ? (
            <ul
              role="listbox"
              aria-labelledby="paroisse-verif-label"
              style={{
                position: 'absolute',
                top: '100%',
                left: 0,
                right: 0,
                zIndex: 10,
                marginTop: 2,
                background: 'var(--c-surface)',
                border: '1px solid var(--c-border)',
                borderRadius: 'var(--r-2)',
                boxShadow: 'var(--sh-2)',
                listStyle: 'none',
                padding: 0,
                overflow: 'hidden',
              }}
            >
              {paroisses.map((p, i, arr) => (
                <li
                  key={p.id}
                  data-paroisse-id={p.id}
                  role="option"
                  aria-selected={p.id === currentParoisseId}
                  tabIndex={0}
                  onClick={() => {
                    setValue('paroisseId', p.id)
                    setParoisseOpen(false)
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      setValue('paroisseId', p.id)
                      setParoisseOpen(false)
                    }
                  }}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 8,
                    padding: '10px 14px',
                    cursor: 'pointer',
                    borderBottom: i < arr.length - 1 ? '0.5px solid var(--c-divider)' : 'none',
                    background:
                      p.id === currentParoisseId
                        ? 'color-mix(in srgb, var(--c-secondary) 8%, transparent)'
                        : 'transparent',
                  }}
                >
                  <span
                    style={{
                      width: 8,
                      height: 8,
                      borderRadius: '50%',
                      background: getParoisseCouleur(p.nom),
                      flexShrink: 0,
                    }}
                  />
                  <span style={{ fontSize: 14, color: 'var(--c-text)' }}>{p.nom}</span>
                  {p.id === currentParoisseId ? (
                    <svg
                      width={14}
                      height={14}
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="var(--c-secondary)"
                      strokeWidth={2}
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      style={{ marginLeft: 'auto' }}
                      aria-hidden="true"
                    >
                      <path d="M5 12.5 9.5 17 19 7" />
                    </svg>
                  ) : null}
                </li>
              ))}
            </ul>
          ) : null}
        </div>
        {errors.paroisseId?.message ? (
          <p style={{ marginTop: 4, fontSize: 11, color: 'var(--c-urgent)' }}>
            {errors.paroisseId.message}
          </p>
        ) : null}

        {/* Nom complet (lecture seule) */}
        <label
          className="micro"
          htmlFor="nomComplet-display"
          style={{ marginTop: 16, display: 'block' }}
        >
          Nom complet
        </label>
        <div
          id="nomComplet-display"
          style={{
            marginTop: 8,
            padding: '10px 12px',
            border: '1px solid var(--c-border)',
            borderRadius: 'var(--r-2)',
            fontSize: 14,
            color: 'var(--c-text)',
            background: 'var(--c-neutral-50)',
          }}
          aria-readonly="true"
        >
          {defaultNom}
        </div>
        <input type="hidden" {...register('nomComplet')} />

        {/* Comment */}
        <label
          className="micro"
          htmlFor="commentOnMeConnait"
          style={{ marginTop: 16, display: 'block' }}
        >
          Comment on me connaît à la paroisse{' '}
          <span style={{ textTransform: 'none', color: 'var(--c-text-faint)', fontWeight: 400 }}>
            (facultatif)
          </span>
        </label>
        <textarea
          id="commentOnMeConnait"
          {...register('commentOnMeConnait')}
          rows={3}
          maxLength={300}
          placeholder="Je chante dans la chorale, j'accompagne le caté CE2…"
          style={{
            display: 'block',
            width: '100%',
            marginTop: 8,
            padding: '10px 12px',
            border: '1px solid var(--c-border)',
            borderRadius: 'var(--r-2)',
            minHeight: 70,
            fontSize: 14,
            color: 'var(--c-text-secondary)',
            lineHeight: 1.5,
            fontStyle: 'italic',
            background: 'transparent',
            resize: 'none',
            outline: 'none',
          }}
        />
        {errors.commentOnMeConnait?.message ? (
          <p style={{ marginTop: 4, fontSize: 11, color: 'var(--c-urgent)' }}>
            {errors.commentOnMeConnait.message}
          </p>
        ) : null}

        {/* Charte */}
        <div style={{ display: 'flex', alignItems: 'flex-start', gap: 10, marginTop: 14 }}>
          <input
            id="charteAcceptee"
            type="checkbox"
            {...register('charteAcceptee')}
            aria-required="true"
            style={{ marginTop: 2, flexShrink: 0 }}
          />
          <label
            htmlFor="charteAcceptee"
            style={{ fontSize: 12, color: 'var(--c-text-secondary)', lineHeight: 1.5 }}
          >
            J&apos;accepte la{' '}
            <a
              href="/legal/charte-communautaire"
              target="_blank"
              rel="noopener noreferrer"
              style={{ color: 'var(--c-secondary)', textDecoration: 'underline' }}
            >
              charte communautaire
            </a>{' '}
            : courtoisie, respect, pas de prosélytisme.
          </label>
        </div>
        {errors.charteAcceptee?.message ? (
          <p style={{ marginTop: 4, fontSize: 11, color: 'var(--c-urgent)' }}>
            {errors.charteAcceptee.message}
          </p>
        ) : null}
      </div>

      {/* ── Submit ── */}
      <button
        type="submit"
        disabled={isSubmitting}
        className="btn btn-primary btn-block"
        style={{
          marginTop: 14,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 6,
          fontSize: 14,
          padding: '12px',
          opacity: isSubmitting ? 0.6 : 1,
        }}
      >
        <svg
          width={16}
          height={16}
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth={1.6}
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <path d="M22 2 11 13M22 2l-7 20-4-9-9-4z" />
        </svg>
        {isSubmitting ? 'Envoi en cours…' : 'Envoyer ma demande'}
      </button>

      <p style={{ fontSize: 11, color: 'var(--c-text-muted)', marginTop: 14, lineHeight: 1.5 }}>
        En cas de refus, un délai de 48 h s&apos;applique avant une nouvelle tentative. Maximum 2
        demandes par 24 h.
      </p>
    </form>
  )
}
