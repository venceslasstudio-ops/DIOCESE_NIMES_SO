import Link from 'next/link'
import type * as React from 'react'

import {
  Avatar,
  CSecH,
  CTopBar,
  Display,
  KpiTile,
  RoleBadge,
  type Role,
} from '@/components/contributeur/primitives'
import { ActivityRow } from '@/components/contributeur/dashboard-bits'
import { I, type IconName } from '@/components/contributeur/icons'
import type { ActivityItem, ActivityKind } from '@/lib/contributeur/dashboard-data'
import { formatRelativeFr, formatTodayFr } from '@/lib/contributeur/dashboard-format'

// ─────────────────────────────────────────────────────────────
// Top bar : cloche avec compteur réel + avatar aux vraies initiales
// ─────────────────────────────────────────────────────────────

// Libellés locaux (le `ROLES` de primitives est un export de module client,
// illisible depuis un Server Component).
const ROLE_LABEL: Record<Role, string> = {
  pretre: 'Prêtre',
  contributeur: 'Contributeur',
  moderateur: 'Modérateur',
  super: 'Super-admin',
}

export const DashboardTopBar: React.FC<{
  role: Role
  name: string | null
  alertCount: number
}> = ({ role, name, alertCount }) => (
  <CTopBar
    role={role}
    action={
      <>
        <Link
          href="/c/alertes"
          aria-label={
            alertCount > 0
              ? `Alertes (${alertCount} non lue${alertCount > 1 ? 's' : ''})`
              : 'Alertes'
          }
          style={{
            width: 36,
            height: 36,
            borderRadius: 12,
            background: 'var(--c-surface)',
            border: '1px solid var(--c-border)',
            display: 'grid',
            placeItems: 'center',
            color: 'var(--c-text)',
            position: 'relative',
            textDecoration: 'none',
            flexShrink: 0,
          }}
        >
          <I.bell size={17} />
          {alertCount > 0 ? (
            <span
              style={{
                position: 'absolute',
                top: 5,
                right: 6,
                minWidth: 14,
                height: 14,
                padding: '0 3px',
                borderRadius: 999,
                background: 'var(--c-warning-fill)',
                color: '#fff',
                fontSize: 9,
                fontWeight: 700,
                display: 'grid',
                placeItems: 'center',
                border: '1.5px solid var(--c-surface)',
              }}
            >
              {alertCount > 9 ? '9+' : alertCount}
            </span>
          ) : null}
        </Link>
        <Link
          href="/c/profil"
          aria-label="Mon profil"
          style={{ textDecoration: 'none', flexShrink: 0 }}
        >
          <Avatar name={name ?? ROLE_LABEL[role]} size={36} color="var(--c-primary)" />
        </Link>
      </>
    }
  />
)

// ─────────────────────────────────────────────────────────────
// En-tête : « Bonjour {prénom}, » + date du jour réelle
// ─────────────────────────────────────────────────────────────

export const DashboardGreeting: React.FC<{
  role: Role
  firstName: string | null
  meta?: React.ReactNode
  intro: React.ReactNode
}> = ({ role, firstName, meta, intro }) => {
  const today = formatTodayFr()
  return (
    <div style={{ padding: '6px 16px 6px' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 6 }}>
        <RoleBadge role={role} />
        {meta}
      </div>
      <Display size={26}>
        {firstName ? (
          <>
            Bonjour <span className="display-italic">{firstName}</span>,
            <br />
            {today}
          </>
        ) : (
          <>
            Bonjour,
            <br />
            <span className="display-italic">{today}</span>
          </>
        )}
      </Display>
      <p className="body-sm" style={{ marginTop: 8 }}>
        {intro}
      </p>
    </div>
  )
}

// ─────────────────────────────────────────────────────────────
// « À faire maintenant » : KpiTiles cliquables, zéros masqués
// ─────────────────────────────────────────────────────────────

export interface TodoTile {
  label: string
  count: number
  href: string
  sub?: string
  urgent?: boolean
}

export const TodoSection: React.FC<{ tiles: TodoTile[] }> = ({ tiles }) => {
  const visible = tiles.filter((t) => t.count > 0)
  return (
    <>
      <CSecH title="À faire maintenant" />
      {visible.length === 0 ? (
        <div style={{ padding: '0 16px' }}>
          <div
            className="surface"
            style={{ padding: 16, display: 'flex', gap: 12, alignItems: 'center' }}
          >
            <span
              className="tile-icon"
              style={{ background: 'var(--c-success-bg)', color: 'var(--c-success)' }}
              aria-hidden="true"
            >
              <I.check size={18} />
            </span>
            <div>
              <div style={{ fontSize: 13, fontWeight: 600 }}>Tout est à jour</div>
              <div className="body-sm" style={{ marginTop: 2 }}>
                Rien ne vous attend pour le moment. Belle journée à vous.
              </div>
            </div>
          </div>
        </div>
      ) : (
        <div
          style={{
            padding: '0 16px',
            display: 'grid',
            gridTemplateColumns: '1fr 1fr',
            gap: 8,
          }}
        >
          {visible.map((t) => (
            <Link
              key={t.label}
              href={t.href}
              className="tap"
              style={{
                textDecoration: 'none',
                color: 'inherit',
                display: 'block',
                borderRadius: 'var(--r-3)',
                gridColumn: visible.length === 1 ? '1 / -1' : undefined,
              }}
            >
              <KpiTile
                label={t.label}
                value={String(t.count)}
                sub={t.sub}
                accent={t.urgent ? 'var(--c-warning)' : 'var(--c-primary)'}
                bg={t.urgent ? 'var(--c-warning-bg)' : 'var(--c-surface)'}
              />
            </Link>
          ))}
        </div>
      )}
    </>
  )
}

// ─────────────────────────────────────────────────────────────
// « Publier » : tuiles vers le composer unifié
// ─────────────────────────────────────────────────────────────

type PublishType = 'annonce' | 'homelie' | 'evenement'

const PUBLISH_TILES: Record<
  PublishType,
  { label: string; icon: IconName; pastel: string; ink: string }
> = {
  annonce: { label: 'Annonce', icon: 'mega', pastel: 'var(--pastel-blue)', ink: 'var(--p-nde)' },
  homelie: {
    label: 'Homélie',
    icon: 'candle',
    pastel: 'var(--pastel-amber)',
    ink: 'var(--c-tertiary)',
  },
  evenement: {
    label: 'Événement',
    icon: 'calendar',
    pastel: 'var(--pastel-rose)',
    ink: 'var(--lit-rose)',
  },
}

export const PublishSection: React.FC<{ types: PublishType[] }> = ({ types }) => (
  <>
    <CSecH title="Publier" />
    <div
      style={{
        padding: '0 16px',
        display: 'grid',
        gridTemplateColumns: `repeat(${types.length}, 1fr)`,
        gap: 8,
      }}
    >
      {types.map((type) => {
        const t = PUBLISH_TILES[type]
        const Icon = I[t.icon]
        return (
          <Link
            key={type}
            href={`/c/publier?type=${type}`}
            className="surface tap"
            style={{
              padding: '14px 12px',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'flex-start',
              gap: 10,
              textDecoration: 'none',
              color: 'var(--c-text)',
            }}
          >
            <span
              className="tile-icon"
              style={{ background: t.pastel, color: t.ink, width: 34, height: 34 }}
              aria-hidden="true"
            >
              <Icon size={17} />
            </span>
            <span style={{ fontSize: 11.5, fontWeight: 600 }}>{t.label}</span>
          </Link>
        )
      })}
    </div>
  </>
)

// ─────────────────────────────────────────────────────────────
// « Mon activité » : derniers documents réels avec statut réel
// ─────────────────────────────────────────────────────────────

const KIND_ICON: Record<ActivityKind, IconName> = {
  annonce: 'mega',
  evenement: 'calendar',
  homelie: 'candle',
}

export const ActivitySection: React.FC<{
  items: ActivityItem[]
  title?: string
  /** Affiché quand la liste est vide (sinon section masquée). */
  emptyHint?: string
}> = ({ items, title = 'Mon activité', emptyHint }) => {
  if (items.length === 0 && !emptyHint) return null
  return (
    <>
      <CSecH
        title={title}
        action={
          items.length > 0 ? (
            <Link href="/c/contenu" style={{ color: 'inherit', textDecoration: 'none' }}>
              Tout voir
            </Link>
          ) : undefined
        }
      />
      <div style={{ padding: '0 16px' }}>
        {items.length === 0 ? (
          <div
            className="surface"
            style={{ padding: 16, display: 'flex', gap: 12, alignItems: 'center' }}
          >
            <span
              className="tile-icon"
              style={{ background: 'var(--pastel-blue)', color: 'var(--p-nde)' }}
              aria-hidden="true"
            >
              <I.sparkles size={18} />
            </span>
            <div>
              <div style={{ fontSize: 13, fontWeight: 600 }}>
                Rien à montrer pour l&apos;instant
              </div>
              <div className="body-sm" style={{ marginTop: 2 }}>
                {emptyHint}
              </div>
            </div>
          </div>
        ) : (
          <div className="surface" style={{ padding: '0 14px' }}>
            {items.map((item, idx) => (
              <ActivityRow
                key={item.id}
                icon={KIND_ICON[item.kind]}
                title={item.titre}
                sub={item.paroisseLabel}
                status={item.status}
                time={formatRelativeFr(item.updatedAt)}
                color={item.paroisseColor}
                last={idx === items.length - 1}
              />
            ))}
          </div>
        )}
      </div>
    </>
  )
}
