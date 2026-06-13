'use client'

// Écran de succès du composer (M2 audit 2026-06-13) : remplace la redirection
// sèche vers /c/contenu?created=1. Check animé CSS, statut clair selon le
// parcours (relecture contributeur / publication directe / programmation /
// brouillon) et deux sorties : « Voir dans Contenu » et « Publier autre chose ».

import Link from 'next/link'
import * as React from 'react'

import { I } from '@/components/contributeur/icons'

import { formatDateFr, TYPE_META, type TypeContenu } from './config'

type Mode = 'draft' | 'publish' | 'schedule'

interface SuccessScreenProps {
  type: TypeContenu
  mode: Mode
  /** Contributeur dont le contenu part en relecture avant publication. */
  enReview: boolean
  /** Valeur datetime-local si mode === 'schedule'. */
  scheduledFor?: string
  roleQS: string
  /** Mode édition : le document existait déjà (copy adaptée). */
  edited?: boolean
}

const CHECK_STYLES = `
@keyframes c-pop {
  0% { transform: scale(0.4); opacity: 0; }
  70% { transform: scale(1.08); }
  100% { transform: scale(1); opacity: 1; }
}
@keyframes c-draw {
  to { stroke-dashoffset: 0; }
}
@keyframes c-rise {
  from { transform: translateY(10px); opacity: 0; }
  to { transform: translateY(0); opacity: 1; }
}
.c-success-check { animation: c-pop 420ms cubic-bezier(0.34, 1.56, 0.64, 1) both; }
.c-success-check path {
  stroke-dasharray: 36;
  stroke-dashoffset: 36;
  animation: c-draw 360ms ease-out 260ms forwards;
}
.c-success-body { animation: c-rise 380ms ease-out 180ms both; }
@media (prefers-reduced-motion: reduce) {
  .c-success-check, .c-success-body { animation: none; }
  .c-success-check path { stroke-dashoffset: 0; animation: none; }
}
`

const Step: React.FC<{
  state: 'done' | 'current' | 'todo'
  label: string
  sub: string
}> = ({ state, label, sub }) => (
  <div style={{ display: 'flex', gap: 10, alignItems: 'flex-start' }}>
    <span
      aria-hidden="true"
      style={{
        width: 22,
        height: 22,
        borderRadius: 999,
        flexShrink: 0,
        display: 'grid',
        placeItems: 'center',
        background:
          state === 'done'
            ? 'var(--c-success)'
            : state === 'current'
              ? 'var(--pastel-amber)'
              : 'var(--c-bg-2)',
        color: state === 'done' ? '#fff' : 'var(--c-text-muted)',
        border: state === 'todo' ? '1px dashed var(--c-border)' : 'none',
        fontSize: 11,
      }}
    >
      {state === 'done' ? (
        <I.check size={12} />
      ) : state === 'current' ? (
        <I.clock size={12} />
      ) : null}
    </span>
    <div style={{ paddingTop: 1 }}>
      <div
        style={{
          fontSize: 12.5,
          fontWeight: 600,
          color: state === 'todo' ? 'var(--c-text-muted)' : 'var(--c-text)',
        }}
      >
        {label}
      </div>
      <div style={{ fontSize: 11, color: 'var(--c-text-muted)', marginTop: 1 }}>{sub}</div>
    </div>
  </div>
)

export const SuccessScreen: React.FC<SuccessScreenProps> = ({
  type,
  mode,
  enReview,
  scheduledFor,
  roleQS,
  edited = false,
}) => {
  const label = TYPE_META[type].label.toLowerCase()

  let heading: string
  let detail: string
  if (edited && mode === 'draft') {
    heading = 'Modifications enregistrées'
    detail = `Votre ${label} reste en brouillon — retrouvez-${type === 'annonce' ? 'la' : 'le'} dans Contenu.`
  } else if (edited && mode === 'publish' && !enReview) {
    heading = 'C’est mis à jour !'
    detail = `Votre ${label} modifié${type === 'annonce' || type === 'mission' ? 'e' : ''} est en ligne, visible par les paroissiens.`
  } else if (mode === 'draft') {
    heading = 'Brouillon enregistré'
    detail = `Votre ${label} vous attend dans Contenu — reprenez-${type === 'annonce' ? 'la' : 'le'} quand vous voulez.`
  } else if (mode === 'schedule') {
    heading = 'C’est programmé !'
    detail = scheduledFor
      ? `Publication automatique le ${formatDateFr(scheduledFor, true)}.`
      : 'La publication se fera automatiquement à la date choisie.'
  } else if (enReview) {
    heading = 'C’est envoyé !'
    detail = 'Merci pour votre contribution. Voici les prochaines étapes :'
  } else {
    heading = 'C’est publié !'
    detail = `Votre ${label} est en ligne, visible par les paroissiens.`
  }

  return (
    <div
      className="c-scroll"
      style={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '24px 22px 90px',
        textAlign: 'center',
      }}
    >
      <style>{CHECK_STYLES}</style>
      <div
        className="c-success-check"
        role="img"
        aria-label="Succès"
        style={{
          width: 76,
          height: 76,
          borderRadius: 999,
          background: 'var(--c-success-bg)',
          display: 'grid',
          placeItems: 'center',
          marginBottom: 18,
        }}
      >
        <svg width="38" height="38" viewBox="0 0 38 38" fill="none" aria-hidden="true">
          <path
            d="M9 20l7 7 13-15"
            stroke="var(--c-success)"
            strokeWidth="3.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </div>

      <div className="c-success-body" style={{ width: '100%', maxWidth: 320 }}>
        <h2
          style={{
            margin: 0,
            fontFamily: 'var(--ff-display)',
            fontSize: 24,
            fontWeight: 600,
            letterSpacing: '-0.02em',
          }}
        >
          {heading}
        </h2>
        <p
          style={{
            margin: '10px 0 0',
            fontSize: 13,
            lineHeight: 1.55,
            color: 'var(--c-text-muted)',
          }}
        >
          {detail}
        </p>

        {type === 'homelie' && mode !== 'draft' ? (
          <div
            className="surface"
            style={{
              marginTop: 18,
              padding: 16,
              display: 'flex',
              flexDirection: 'column',
              gap: 14,
              textAlign: 'left',
            }}
          >
            <Step
              state="done"
              label="Texte publié"
              sub="Votre homélie est en ligne dès maintenant"
            />
            <Step
              state="current"
              label="Lecture audio en préparation"
              sub="La voix est générée automatiquement — disponible d’ici 10 à 15 minutes"
            />
            <Step state="todo" label="Écoute" sub="L’audio apparaîtra sur la page de l’homélie" />
          </div>
        ) : null}

        {mode === 'publish' && enReview ? (
          <div
            className="surface"
            style={{
              marginTop: 18,
              padding: 16,
              display: 'flex',
              flexDirection: 'column',
              gap: 14,
              textAlign: 'left',
            }}
          >
            <Step state="done" label="Soumis" sub="Votre contenu est bien arrivé" />
            <Step state="current" label="Relecture" sub="Un prêtre ou un modérateur le relit" />
            <Step state="todo" label="Publication" sub="Mise en ligne après validation" />
          </div>
        ) : null}

        {mode === 'schedule' && scheduledFor ? (
          <div
            style={{
              marginTop: 16,
              display: 'inline-flex',
              alignItems: 'center',
              gap: 7,
              padding: '7px 14px',
              borderRadius: 9999,
              background: 'var(--pastel-blue)',
              color: 'var(--p-nde)',
              fontSize: 12,
              fontWeight: 600,
            }}
          >
            <I.clock size={13} />
            Programmé pour le {formatDateFr(scheduledFor, true)}
          </div>
        ) : null}

        <div style={{ display: 'flex', flexDirection: 'column', gap: 9, marginTop: 24 }}>
          <Link href={`/c/contenu${roleQS}`} className="btn btn-primary btn-block">
            Voir dans Contenu
          </Link>
          <Link href={`/c/publier${roleQS}`} className="btn btn-secondary btn-block">
            Publier autre chose
          </Link>
        </div>
      </div>
    </div>
  )
}
