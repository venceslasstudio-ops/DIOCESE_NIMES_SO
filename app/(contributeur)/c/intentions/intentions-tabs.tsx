'use client'

import Link from 'next/link'
import * as React from 'react'

import { Tabs } from '@heroui/react'

import { I } from '@/components/contributeur/icons'
import { formatRelativeTime } from '@/lib/utils/format-relative-time'

export interface ApprovedIntention {
  id: string
  texte: string
  author: string | null
  createdAt: string
}

interface IntentionsTabsProps {
  /** Nombre d'intentions en attente de modération (file `/c/moderation`). */
  pendingCount: number
  /** Intentions approuvées récentes (M5 — vue absente jusqu'ici). */
  approved: ApprovedIntention[]
  /** Rôle démo à propager sur les liens (`pretre`…), sinon '' en production. */
  roleParam: string
}

// react-aria expose `isSelected` / `isFocusVisible` via render-prop : on style
// l'onglet sans dépendre d'un thème HeroUI global (absent sous `.c-app`), et on
// garde un anneau de focus visible au clavier (WCAG — `all: unset` sur le Tab).
const tabStyle = (isSelected: boolean, isFocusVisible: boolean): React.CSSProperties => ({
  flex: 1,
  height: 38,
  display: 'inline-flex',
  alignItems: 'center',
  justifyContent: 'center',
  gap: 6,
  borderRadius: 999,
  fontSize: 12.5,
  fontWeight: 600,
  cursor: 'pointer',
  border: 'none',
  background: isSelected ? 'var(--c-primary)' : 'transparent',
  color: isSelected ? '#F4EFE7' : 'var(--c-text-muted)',
  boxShadow: isFocusVisible ? '0 0 0 2px var(--c-primary)' : 'none',
  transition: 'background 120ms ease, color 120ms ease',
})

const countPill = (isSelected: boolean): React.CSSProperties => ({
  minWidth: 18,
  height: 18,
  padding: '0 5px',
  borderRadius: 999,
  fontSize: 10.5,
  fontWeight: 700,
  display: 'inline-grid',
  placeItems: 'center',
  background: isSelected ? 'rgba(244,239,231,0.22)' : 'var(--c-bg-2)',
  color: isSelected ? '#F4EFE7' : 'var(--c-text-muted)',
})

export function IntentionsTabs({ pendingCount, approved, roleParam }: IntentionsTabsProps) {
  const moderationHref = `/c/moderation?type=intentions${roleParam ? `&role=${roleParam}` : ''}`

  return (
    <Tabs defaultSelectedKey="pending" aria-label="Filtre des intentions de prière">
      <Tabs.List
        style={{
          display: 'flex',
          gap: 4,
          margin: '4px 14px 0',
          padding: 4,
          background: 'var(--c-surface-2)',
          border: '1px solid var(--c-hairline)',
          borderRadius: 999,
        }}
      >
        <Tabs.Tab id="pending" style={{ all: 'unset', flex: 1 }}>
          {({ isSelected, isFocusVisible }: { isSelected: boolean; isFocusVisible: boolean }) => (
            <span style={tabStyle(isSelected, isFocusVisible)}>
              En attente
              {pendingCount > 0 ? (
                <span style={countPill(isSelected)}>
                  {pendingCount > 99 ? '99+' : pendingCount}
                </span>
              ) : null}
            </span>
          )}
        </Tabs.Tab>
        <Tabs.Tab id="approved" style={{ all: 'unset', flex: 1 }}>
          {({ isSelected, isFocusVisible }: { isSelected: boolean; isFocusVisible: boolean }) => (
            <span style={tabStyle(isSelected, isFocusVisible)}>Approuvées</span>
          )}
        </Tabs.Tab>
      </Tabs.List>

      {/* En attente — la file canonique vit dans la modération unifiée. */}
      <Tabs.Panel id="pending" style={{ padding: '14px 14px 24px' }}>
        <div
          className="surface-cream"
          style={{
            padding: '28px 20px',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            textAlign: 'center',
            gap: 10,
          }}
        >
          <span
            className="tile-icon"
            style={{
              width: 48,
              height: 48,
              background: 'var(--c-bg-2)',
              color: 'var(--c-primary)',
            }}
          >
            <I.candle size={22} />
          </span>
          <p style={{ margin: 0, fontSize: 14.5, fontWeight: 600 }}>
            {pendingCount > 0
              ? `${pendingCount} intention${pendingCount > 1 ? 's' : ''} à relire`
              : 'Aucune intention en attente'}
          </p>
          <p
            style={{
              margin: 0,
              fontSize: 12.5,
              lineHeight: 1.5,
              color: 'var(--c-text-muted)',
              maxWidth: 300,
            }}
          >
            {pendingCount > 0
              ? 'Les intentions soumises par la communauté se relisent dans la file de modération unifiée, avec les signalements et les vérifications.'
              : 'Tout est relu. Les nouvelles intentions apparaîtront dans la file de modération.'}
          </p>
          <Link
            href={moderationHref}
            className="btn btn-primary"
            style={{ height: 40, marginTop: 6, fontSize: 13 }}
          >
            Ouvrir la modération
          </Link>
        </div>
      </Tabs.Panel>

      {/* Approuvées — vue de suivi (M5). */}
      <Tabs.Panel id="approved" style={{ padding: '14px 14px 24px' }}>
        {approved.length === 0 ? (
          <div
            className="surface-cream"
            style={{
              padding: '28px 20px',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              textAlign: 'center',
              gap: 10,
            }}
          >
            <span
              className="tile-icon"
              style={{
                width: 48,
                height: 48,
                background: 'var(--c-bg-2)',
                color: 'var(--c-text-muted)',
              }}
            >
              <I.check size={22} />
            </span>
            <p style={{ margin: 0, fontSize: 14.5, fontWeight: 600 }}>Aucune intention approuvée</p>
            <p
              style={{
                margin: 0,
                fontSize: 12.5,
                lineHeight: 1.5,
                color: 'var(--c-text-muted)',
                maxWidth: 300,
              }}
            >
              Les intentions que vous validez depuis la modération apparaîtront ici, du plus récent
              au plus ancien.
            </p>
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {approved.map((it) => (
              <article
                key={it.id}
                className="surface"
                style={{ padding: 12, display: 'flex', gap: 12, alignItems: 'flex-start' }}
              >
                <span
                  className="tile-icon"
                  style={{ background: 'var(--pastel-amber)', color: 'var(--c-tertiary)' }}
                >
                  <I.candle size={18} />
                </span>
                <div
                  style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', gap: 6 }}
                >
                  <p style={{ margin: 0, fontSize: 13, lineHeight: 1.45, color: 'var(--c-text)' }}>
                    {it.texte}
                  </p>
                  <span style={{ fontSize: 10.5, color: 'var(--c-text-muted)' }}>
                    {it.author ?? 'Anonyme'} · {formatRelativeTime(it.createdAt)}
                  </span>
                </div>
              </article>
            ))}
          </div>
        )}
      </Tabs.Panel>
    </Tabs>
  )
}
