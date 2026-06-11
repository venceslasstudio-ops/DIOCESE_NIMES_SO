'use client'

import Link from 'next/link'
import * as React from 'react'

import { I } from '@/components/contributeur/icons'
import { CFrame, type Role } from '@/components/contributeur/primitives'

// La collection homelies exige un fichier audio (champ requis) : tant que
// l'upload média n'est pas branché dans le composer, on affiche un état
// dédié plutôt qu'un formulaire qui échouerait à l'envoi.
// TODO(upload média) : remplacer cet écran par le formulaire homélie complet
// (titre, prêtre, paroisse, date, audio, transcription).
export const HomelieIndisponible: React.FC<{ role: Role; roleQS: string }> = ({ role, roleQS }) => (
  <CFrame>
    <div className="c-topbar">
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
          margin: 0,
          fontFamily: 'var(--ff-display)',
          fontSize: 17,
          fontWeight: 600,
          letterSpacing: '-0.02em',
        }}
      >
        Nouvelle homélie
      </h1>
    </div>

    <div className="c-scroll" style={{ display: 'flex', flexDirection: 'column' }}>
      <div style={{ padding: '40px 24px', textAlign: 'center' }}>
        <span
          className="tile-icon"
          style={{
            background: 'var(--pastel-amber)',
            width: 56,
            height: 56,
            margin: '0 auto 18px',
            color: 'var(--c-tertiary)',
          }}
        >
          <I.mic size={26} />
        </span>
        <h2
          style={{
            fontFamily: 'var(--ff-display)',
            fontSize: 22,
            fontWeight: 600,
            letterSpacing: '-0.02em',
            margin: '0 0 10px',
          }}
        >
          Une homélie commence par sa voix
        </h2>
        <p
          style={{
            margin: '0 auto',
            maxWidth: 300,
            fontSize: 13.5,
            lineHeight: 1.55,
            color: 'var(--c-text-muted)',
          }}
        >
          Le dépôt d&rsquo;une homélie demande son enregistrement audio. Le téléversement depuis cet
          espace arrive très prochainement.
        </p>

        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            gap: 10,
            marginTop: 26,
            maxWidth: 320,
            marginLeft: 'auto',
            marginRight: 'auto',
          }}
        >
          {role === 'pretre' || role === 'super' ? (
            <Link href="/admin/collections/homelies/create" className="btn btn-secondary">
              Déposer via l&rsquo;outil d&rsquo;administration
            </Link>
          ) : null}
          <Link href={`/c/publier${roleQS}`} className="btn btn-ghost">
            Choisir un autre type de contenu
          </Link>
        </div>
      </div>
    </div>
  </CFrame>
)
