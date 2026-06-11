import Link from 'next/link'
import { getPayload } from 'payload'
import config from '@payload-config'

import { CFrame, CNavbar, CTopBar, Display, RoleBadge } from '@/components/contributeur/primitives'
import { I } from '@/components/contributeur/icons'
import { requireModerationAccess } from '@/lib/contributeur/moderation-auth'
import { getModerationInbox } from '@/lib/contributeur/moderation-data'
import { getUnreadAlertsCount } from '@/lib/contributeur/dashboard-data'
import {
  FILTER_TO_KIND,
  type InboxCounts,
  type InboxFilter,
} from '@/lib/contributeur/moderation-types'
import { formatRelativeTime } from '@/lib/utils/format-relative-time'

import { InboxList } from './inbox-list'

export const dynamic = 'force-dynamic'

export const metadata = { title: 'Modération' }

const FILTERS: { id: InboxFilter; label: string; countKey: keyof InboxCounts }[] = [
  { id: 'tous', label: 'Tout', countKey: 'total' },
  { id: 'signalements', label: 'Signalements', countKey: 'signalements' },
  { id: 'commentaires', label: 'Commentaires', countKey: 'commentaires' },
  { id: 'verifications', label: 'Comptes', countKey: 'verifications' },
  { id: 'intentions', label: 'Intentions', countKey: 'intentions' },
]

function isFilter(value: string | undefined): value is InboxFilter {
  return FILTERS.some((f) => f.id === value)
}

export default async function ModerationInboxPage({
  searchParams,
}: {
  searchParams: Promise<{ role?: string; type?: string }>
}) {
  const params = await searchParams
  const { uiRole, user } = await requireModerationAccess(params.role)
  const payload = await getPayload({ config })
  const [{ items, counts }, alertCount] = await Promise.all([
    getModerationInbox(),
    getUnreadAlertsCount(payload, user?.id),
  ])

  const filter: InboxFilter = isFilter(params.type) ? params.type : 'tous'
  const visibleItems =
    filter === 'tous' ? items : items.filter((it) => it.kind === FILTER_TO_KIND[filter])

  const hrefFor = (f: InboxFilter) => {
    const query = new URLSearchParams()
    if (f !== 'tous') query.set('type', f)
    if (params.role) query.set('role', params.role)
    const qs = query.toString()
    return qs ? `/c/moderation?${qs}` : '/c/moderation'
  }

  const oldest = visibleItems[0]

  return (
    <CFrame>
      <CTopBar role={uiRole} badge={alertCount} />

      <div className="c-scroll">
        <div style={{ padding: '4px 16px 6px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 6 }}>
            <RoleBadge role={uiRole} />
          </div>
          <Display size={28}>
            À <span className="display-italic">traiter</span>
          </Display>
          <p className="body-sm" style={{ margin: '8px 0 0' }}>
            {counts.total === 0 ? (
              'Rien en attente. Vous êtes à jour.'
            ) : (
              <>
                <strong style={{ color: 'var(--c-text)' }}>
                  {counts.total} {counts.total > 1 ? 'éléments attendent' : 'élément attend'}
                </strong>{' '}
                votre attention
                {oldest ? ` · le plus ancien : ${formatRelativeTime(oldest.createdAt)}` : null}.
              </>
            )}
          </p>
        </div>

        {/* Chips de filtre par type */}
        <nav
          aria-label="Filtrer par type"
          style={{
            padding: '12px 16px 6px',
            display: 'flex',
            gap: 6,
            flexWrap: 'wrap',
          }}
        >
          {FILTERS.map((f) => {
            const count = counts[f.countKey]
            const active = filter === f.id
            return (
              <Link
                key={f.id}
                href={hrefFor(f.id)}
                className={`chip ${active ? 'dark' : 'outline'}`}
                aria-current={active ? 'true' : undefined}
                style={{ textDecoration: 'none', flexShrink: 0 }}
              >
                {f.label}
                {count > 0 ? ` · ${count}` : ''}
              </Link>
            )
          })}
        </nav>

        {visibleItems.length === 0 ? (
          <div style={{ padding: '48px 32px', textAlign: 'center' }}>
            <div
              className="tile-icon"
              style={{
                width: 52,
                height: 52,
                margin: '0 auto 14px',
                background: 'var(--c-success-bg)',
                color: 'var(--c-success)',
                borderRadius: 16,
              }}
            >
              <I.check size={24} />
            </div>
            <Display size={20} as="h2">
              Tout est <span className="display-italic">traité</span>
            </Display>
            <p className="body-sm" style={{ margin: '10px auto 0', maxWidth: 280 }}>
              {filter === 'tous'
                ? 'Rien à modérer pour le moment. Merci pour votre vigilance, la communauté peut échanger sereinement.'
                : 'Rien en attente dans cette catégorie. Vous pouvez souffler.'}
            </p>
          </div>
        ) : (
          <InboxList items={visibleItems} />
        )}

        {/* Accès secondaires */}
        <div style={{ padding: '14px 16px 24px', display: 'flex', gap: 8 }}>
          <Link
            href="/c/moderation/audit"
            className="chip outline"
            style={{ textDecoration: 'none' }}
          >
            <I.list size={12} /> Journal d&apos;audit
          </Link>
          <Link
            href="/c/moderation/suspendus"
            className="chip outline"
            style={{ textDecoration: 'none' }}
          >
            <I.ban size={12} /> Comptes suspendus
          </Link>
        </div>
      </div>

      <CNavbar active="moderation" role={uiRole} badge={{ moderation: counts.total }} />
    </CFrame>
  )
}
