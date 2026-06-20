import Link from 'next/link'
import * as React from 'react'

import { I } from '@/components/contributeur/icons'
import { CFrame, CNavbar, CTopBar, Display, type Role } from '@/components/contributeur/primitives'

import { TYPE_META, typesPourRole, type TypeContenu } from './config'

// Tuiles pastel alternées (B0 : pastels réservés aux tuiles d'icônes).
const PASTELS = [
  { bg: 'var(--pastel-amber)', fg: 'var(--c-tertiary)' },
  { bg: 'var(--pastel-blue)', fg: 'var(--p-nde)' },
  { bg: 'var(--pastel-rose)', fg: 'var(--lit-rose)' },
] as const

export const ChoiceScreen: React.FC<{ role: Role; roleQS: string }> = ({ role, roleQS }) => {
  const types = typesPourRole(role)
  const sep = roleQS ? `${roleQS}&` : '?'

  return (
    <CFrame>
      <CTopBar role={role} />
      <div className="c-scroll">
        <header style={{ padding: '22px 16px 16px' }}>
          {types.length > 0 ? (
            <>
              <Display size={28}>
                Que voulez-vous <span className="display-italic">publier</span> ?
              </Display>
              <p className="body-sm" style={{ margin: '9px 0 0', maxWidth: 320 }}>
                Choisissez un type de contenu. Vous pourrez vérifier l&rsquo;aperçu avant de
                publier.
              </p>
            </>
          ) : (
            <Display size={28}>
              <span className="display-italic">Publier</span>
            </Display>
          )}
        </header>

        {types.length > 0 ? (
          <nav
            aria-label="Types de contenu"
            style={{ padding: '0 16px', display: 'grid', gap: 10 }}
          >
            {types.map((t: TypeContenu, i) => {
              const meta = TYPE_META[t]
              const Icon = I[meta.icon]
              const pastel = PASTELS[i % PASTELS.length] ?? PASTELS[0]
              return (
                <Link
                  key={t}
                  href={`/c/publier${sep}type=${t}`}
                  className="surface"
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 13,
                    padding: '14px 14px',
                    textDecoration: 'none',
                    color: 'inherit',
                  }}
                >
                  <span className="tile-icon" style={{ background: pastel.bg, color: pastel.fg }}>
                    <Icon size={19} />
                  </span>
                  <span style={{ flex: 1, minWidth: 0 }}>
                    <span style={{ display: 'block', fontSize: 15, fontWeight: 600 }}>
                      {meta.label}
                    </span>
                    <span
                      style={{
                        display: 'block',
                        marginTop: 2,
                        fontSize: 12.5,
                        lineHeight: 1.4,
                        color: 'var(--c-text-muted)',
                      }}
                    >
                      {meta.description}
                    </span>
                  </span>
                  <I.chevronRight size={16} color="var(--c-text-mute2)" />
                </Link>
              )
            })}
          </nav>
        ) : (
          <div style={{ padding: '24px 24px', textAlign: 'center' }}>
            <span
              className="tile-icon"
              style={{
                background: 'var(--pastel-blue)',
                width: 56,
                height: 56,
                margin: '8px auto 18px',
                color: 'var(--p-nde)',
              }}
            >
              <I.shield size={26} />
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
              Votre mission est ailleurs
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
              La modération veille sur les contenus plutôt qu&rsquo;elle n&rsquo;en publie.
              Retrouvez les signalements et les comptes à vérifier dans votre inbox.
            </p>
            <div style={{ marginTop: 24, maxWidth: 320, margin: '24px auto 0' }}>
              <Link href="/c/moderation" className="btn btn-primary btn-block">
                Ouvrir la modération
              </Link>
            </div>
          </div>
        )}
      </div>
      <CNavbar active="publier" role={role} />
    </CFrame>
  )
}
