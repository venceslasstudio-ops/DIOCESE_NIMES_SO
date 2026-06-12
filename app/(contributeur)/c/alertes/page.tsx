import Link from 'next/link'
import { getPayload } from 'payload'
import config from '@payload-config'

import { CFrame, CNavbar, CTopBar, type Role } from '@/components/contributeur/primitives'
import { I, type IconName } from '@/components/contributeur/icons'
import { getCurrentUser } from '@/lib/auth/getCurrentUser'
import { getModerationInboxCached } from '@/lib/contributeur/moderation-data'
import { listNotifications } from '@/lib/notifications/queries'
import { formatRelativeTime } from '@/lib/utils/format-relative-time'
import type { Notification, Utilisateur } from '@/payload-types'

import { MarkAllReadButton } from './mark-all-read-button'

export const dynamic = 'force-dynamic'

export const metadata = { title: 'Alertes' }

function toUiRole(role: Utilisateur['role']): Role {
  if (role === 'super-admin') return 'super'
  if (role === 'pretre' || role === 'moderateur') return role
  return 'contributeur'
}

// ─── Icône + tuile pastel par type (B0 : pastel réservé aux tuiles) ───
const TYPE_META: Record<Notification['type'], { icon: IconName; bg: string; fg: string }> = {
  annonce: { icon: 'mega', bg: 'var(--pastel-blue)', fg: 'var(--p-nde)' },
  homelie: { icon: 'candle', bg: 'var(--pastel-amber)', fg: 'var(--c-tertiary)' },
  evenement: { icon: 'calendar', bg: 'var(--pastel-blue)', fg: 'var(--p-nde)' },
  mission: { icon: 'handHeart', bg: 'var(--pastel-amber)', fg: 'var(--c-tertiary)' },
  intention: { icon: 'flame', bg: 'var(--pastel-amber)', fg: 'var(--c-tertiary)' },
  commentaire: { icon: 'chatBubble', bg: 'var(--pastel-blue)', fg: 'var(--p-nde)' },
  message: { icon: 'mail', bg: 'var(--pastel-blue)', fg: 'var(--p-nde)' },
  'vie-paroisse': { icon: 'cross', bg: 'var(--pastel-rose)', fg: 'var(--lit-rose)' },
  moderation: { icon: 'shield', bg: 'var(--pastel-rose)', fg: 'var(--lit-rose)' },
  systeme: { icon: 'info', bg: 'var(--c-bg-2)', fg: 'var(--c-secondary)' },
}

interface AlertItem {
  id: number | string
  type: Notification['type']
  title: string
  body?: string | null
  url: string
  read: boolean
  createdAt: string
}

// ─── Données de démo (dev sans session) ──────────────────────
function demoAlerts(): AlertItem[] {
  const ago = (min: number) => new Date(Date.now() - min * 60_000).toISOString()
  return [
    {
      id: 'd1',
      type: 'moderation',
      title: '2 signalements à traiter',
      body: 'Commentaires signalés sur « Carême 2026 » à Bethléem.',
      url: '/c/moderation',
      read: false,
      createdAt: ago(18),
    },
    {
      id: 'd2',
      type: 'annonce',
      title: 'Brouillon à valider',
      body: '« Kermesse 2026 » proposé par Claire Roux (Notre-Dame des Enfants).',
      url: '/c/contenu?type=annonce',
      read: false,
      createdAt: ago(120),
    },
    {
      id: 'd3',
      type: 'intention',
      title: '12 nouvelles intentions de prière',
      body: 'Reçues depuis dimanche dernier.',
      url: '/c/moderation',
      read: false,
      createdAt: ago(300),
    },
    {
      id: 'd4',
      type: 'evenement',
      title: 'Veillée de Pentecôte publiée',
      body: 'Visible sur le calendrier de Bethléem.',
      url: '/c/contenu?type=evenement',
      read: true,
      createdAt: ago(60 * 26),
    },
    {
      id: 'd5',
      type: 'systeme',
      title: 'Feuille paroissiale générée',
      body: 'Édition de la semaine 24 prête à imprimer.',
      url: '/c/feuille',
      read: true,
      createdAt: ago(60 * 49),
    },
  ]
}

function toAlertItem(n: Notification): AlertItem {
  return {
    id: n.id,
    type: n.type,
    title: n.title,
    body: n.body,
    url: n.url,
    read: n.read === true,
    createdAt: n.createdAt,
  }
}

function AlertRow({ item }: { item: AlertItem }) {
  const meta = TYPE_META[item.type]
  const Icon = I[meta.icon]
  return (
    <Link
      href={item.url}
      style={{
        display: 'flex',
        alignItems: 'flex-start',
        gap: 12,
        padding: 12,
        borderRadius: 12,
        background: item.read ? 'transparent' : 'var(--c-surface-2)',
        border: item.read ? '1px solid transparent' : '1px solid var(--c-hairline)',
        textDecoration: 'none',
        color: 'inherit',
      }}
    >
      <span className="tile-icon" style={{ background: meta.bg, color: meta.fg }}>
        <Icon size={17} />
      </span>
      <span style={{ flex: 1, minWidth: 0 }}>
        <span
          style={{
            display: 'block',
            fontSize: 13,
            fontWeight: item.read ? 400 : 600,
            lineHeight: 1.3,
          }}
        >
          {item.title}
        </span>
        {item.body ? (
          <span
            style={{
              display: 'block',
              fontSize: 11,
              color: 'var(--c-text-muted)',
              marginTop: 3,
              lineHeight: 1.4,
            }}
          >
            {item.body}
          </span>
        ) : null}
      </span>
      <span
        style={{
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'flex-end',
          gap: 6,
          flexShrink: 0,
        }}
      >
        <span style={{ fontSize: 10, color: 'var(--c-text-muted)', whiteSpace: 'nowrap' }}>
          {formatRelativeTime(item.createdAt)}
        </span>
        {!item.read ? (
          <span
            aria-label="Non lue"
            style={{
              width: 8,
              height: 8,
              borderRadius: 999,
              background: 'var(--c-primary)',
            }}
          />
        ) : null}
      </span>
    </Link>
  )
}

function EmptyState({ moderationPending }: { moderationPending: number | null }) {
  return (
    <div style={{ padding: '56px 32px', textAlign: 'center' }}>
      <span
        className="tile-icon"
        style={{
          background: 'var(--c-bg-2)',
          color: 'var(--c-secondary)',
          width: 48,
          height: 48,
          margin: '0 auto 14px',
        }}
      >
        <I.bell size={21} />
      </span>
      <div style={{ fontSize: 14.5, fontWeight: 600 }}>Aucune alerte pour le moment</div>
      <p className="body-sm" style={{ marginTop: 6, marginBottom: 0 }}>
        Vous serez prévenu ici dès qu&apos;une notification vous concerne : réponses, mentions,
        nouveautés sur vos publications.
      </p>
      {moderationPending !== null && moderationPending > 0 ? (
        <p className="body-sm" style={{ marginTop: 14, marginBottom: 0 }}>
          <Link
            href="/c/moderation"
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 6,
              color: 'var(--c-text)',
              fontWeight: 600,
              textDecoration: 'none',
              borderBottom: '1px solid var(--c-border-2)',
              paddingBottom: 1,
            }}
          >
            <I.shield size={13} aria-hidden="true" />
            {moderationPending} {moderationPending > 1 ? 'éléments attendent' : 'élément attend'} en
            modération
          </Link>
        </p>
      ) : null}
    </div>
  )
}

// ─── Page ────────────────────────────────────────────────────
export default async function AlertesPage({
  searchParams,
}: {
  searchParams: Promise<{ role?: string }>
}) {
  const params = await searchParams
  const user = await getCurrentUser()

  const demoRoleRaw = params.role ?? 'pretre'
  const allowed: Role[] = ['pretre', 'contributeur', 'moderateur', 'super']
  const demoRole: Role = allowed.includes(demoRoleRaw as Role) ? (demoRoleRaw as Role) : 'pretre'

  let items: AlertItem[]
  let role: Role
  const isDemo = !user

  if (user) {
    role = toUiRole(user.role)
    const payload = await getPayload({ config })
    const { items: docs } = await listNotifications(payload, {
      userId: user.id,
      limit: 30,
      filter: 'all',
    })
    items = docs.map(toAlertItem)
  } else {
    role = demoRole
    items = demoAlerts()
  }

  const unreadCount = items.filter((n) => !n.read).length
  const subtitle =
    unreadCount > 0
      ? `${String(unreadCount)} non lue${unreadCount > 1 ? 's' : ''}${isDemo ? ' · Mode démo' : ''}`
      : isDemo
        ? 'Mode démo'
        : 'Tout est lu'

  // Les signalements/intentions/vérifications ne génèrent pas d'alerte
  // individuelle : ils vivent dans Modération. Pour les rôles qui modèrent,
  // l'empty state pointe vers la file (même source cachée que /c/moderation).
  const moderates = role === 'pretre' || role === 'moderateur' || role === 'super'
  let moderationPending: number | null = null
  if (items.length === 0 && moderates && !isDemo) {
    moderationPending = await getModerationInboxCached()
      .then((inbox) => inbox.counts.total)
      .catch(() => null)
  }

  return (
    <CFrame>
      <CTopBar
        role={role}
        back="/c"
        title="Alertes"
        subtitle={subtitle}
        action={unreadCount > 0 ? <MarkAllReadButton /> : undefined}
      />

      <div className="c-scroll">
        {items.length === 0 ? (
          <EmptyState moderationPending={moderationPending} />
        ) : (
          <div
            style={{
              padding: '10px 14px 24px',
              display: 'flex',
              flexDirection: 'column',
              gap: 4,
            }}
          >
            {items.map((n) => (
              <AlertRow key={n.id} item={n} />
            ))}
          </div>
        )}
      </div>

      <CNavbar active="alertes" role={role} />
    </CFrame>
  )
}
