'use client'

import { useRef } from 'react'

import { trackEvent } from '../../lib/analytics/plausible'
import type { DonationChannel } from '../../lib/dons/schema'
import { DonationIcon } from './donation-icon'

interface DonationChannelCardProps {
  canal: DonationChannel
}

const DEDUP_WINDOW_MS = 500

export function DonationChannelCard({ canal }: DonationChannelCardProps) {
  const isEligible = canal.deductionFiscale.eligible
  const isUrgence = canal.slug === 'urgence-caritative'
  // Le stretched link (toute la card) et le CTA visible peuvent tous deux
  // déclencher onClick si l'utilisateur clique très vite ou si un navigateur
  // mobile relance l'événement après touch. On dédup dans une fenêtre courte
  // pour ne compter qu'une fois côté Plausible.
  const lastTrackAtRef = useRef<number>(0)

  function track(): void {
    const now = Date.now()
    if (now - lastTrackAtRef.current < DEDUP_WINDOW_MS) return
    lastTrackAtRef.current = now
    trackEvent('Dons Channel Clicked', { channel: canal.slug })
  }

  const hostname = new URL(canal.redirection.url).hostname
  const ariaLabel = `${canal.redirection.label} — s'ouvre dans un nouvel onglet sur ${hostname}`

  return (
    <article
      className={`group relative flex flex-col rounded-xl p-6 text-[var(--color-text-on-surface)] shadow-[0_18px_38px_-22px_rgba(28,50,45,0.35)] transition-transform focus-within:ring-2 focus-within:ring-[var(--color-accent)] focus-within:ring-offset-2 focus-within:ring-offset-[var(--color-background)] hover:-translate-y-0.5 motion-safe:duration-200 ${
        isUrgence
          ? 'border border-[color-mix(in_srgb,var(--color-destructive)_35%,transparent)] bg-[color-mix(in_srgb,var(--color-destructive)_5%,var(--color-surface))]'
          : 'bg-[var(--color-surface)]'
      }`}
    >
      {/* Lien invisible qui couvre toute la card (stretched link) */}
      <a
        href={canal.redirection.url}
        target="_blank"
        rel="noopener noreferrer"
        className="absolute inset-0 z-10 rounded-xl"
        aria-hidden="true"
        tabIndex={-1}
        onClick={track}
      >
        <span className="sr-only">{canal.titre}</span>
      </a>
      {isUrgence ? (
        <span
          data-testid="urgence-badge"
          className="absolute -top-2 left-4 inline-block rounded bg-red-600 px-2 py-0.5 text-xs font-medium text-white"
        >
          Urgence
        </span>
      ) : null}

      <div className="flex items-start gap-3">
        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[var(--color-primary)]/8 text-[var(--color-primary)]">
          <DonationIcon name={canal.icone} className="h-5 w-5" />
        </div>
        <div className="min-w-0">
          <h3 className="font-display text-xl font-medium text-[var(--color-primary)]">
            {canal.titre}
          </h3>
          <p className="text-sm text-[var(--color-text-on-surface-muted,#485e59)]">
            {canal.sousTitre}
          </p>
        </div>
      </div>

      <p className="mt-4 text-[15px] leading-relaxed text-[var(--color-text-on-surface-muted,#485e59)]">
        {canal.resume}
      </p>

      {canal.montantSuggere ? (
        <p className="mt-2 text-sm font-medium text-[var(--color-primary)]">
          {canal.montantSuggere}
        </p>
      ) : null}

      <div className="mt-3 flex flex-wrap items-center gap-2">
        <span
          className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${
            isEligible
              ? 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-300'
              : 'bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-300'
          }`}
        >
          {canal.deductionFiscale.texte}
        </span>
        {canal.paroisseSpecifique ? (
          <span className="inline-flex items-center rounded-full bg-[var(--color-primary)]/10 px-2.5 py-0.5 text-xs font-medium text-[var(--color-primary)]">
            Selon paroisse
          </span>
        ) : null}
      </div>

      <p className="mt-3 text-xs text-[var(--color-text-on-surface-muted,#485e59)]/80">
        {canal.transparence}
      </p>

      <div className="mt-5 flex items-center gap-3 border-t border-[rgba(28,50,45,0.12)] pt-4">
        <a
          href={canal.redirection.url}
          target={canal.redirection.openInNewTab ? '_blank' : undefined}
          rel={canal.redirection.rel}
          aria-label={ariaLabel}
          onClick={(e) => {
            e.stopPropagation()
            track()
          }}
          className="relative z-20 inline-flex items-center gap-2 rounded-full bg-[var(--color-primary)] px-5 py-2.5 text-[11px] font-semibold tracking-[1.65px] text-[#f8f3ee] uppercase transition-all hover:bg-[#243b35] hover:shadow-[0_10px_24px_-10px_rgba(28,50,45,0.6)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-accent)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--color-surface)]"
        >
          {canal.redirection.label}
          <span aria-hidden="true" className="text-[10px]">
            ↗
          </span>
        </a>
      </div>
    </article>
  )
}
