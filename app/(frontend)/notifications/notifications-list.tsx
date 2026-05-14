'use client'

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'

import { createBrowserClient } from '@/lib/supabase/client'
import type { Notification } from '@/payload-types'
import { NotificationItem } from './notification-item'
import { NotificationsEmptyState } from './empty-state'
import { setCount } from '@/components/notifications/notification-count-store'

interface RealtimeChannelLike {
  on(
    event: 'postgres_changes',
    filter: { event: string; schema: string; table: string; filter: string },
    callback: (payload: unknown) => void,
  ): RealtimeChannelLike
  subscribe(): RealtimeChannelLike
  unsubscribe(): Promise<unknown>
}

interface Props {
  userId: string
  initialItems: Notification[]
  initialUnreadCount: number
  initialNextCursor: string | null
  initialFilter: 'all' | 'unread'
}

const SECTION_LABELS = {
  today: "Aujourd'hui",
  thisWeek: 'Cette semaine',
  older: 'Plus ancien',
}

const TAB_IDS = {
  all: 'tab-all',
  unread: 'tab-unread',
} as const

function groupByKey(items: Notification[]): Map<string, Notification[]> {
  const map = new Map<string, Notification[]>()
  for (const item of items) {
    const key = item.groupKey ?? `single-${String(item.id)}`
    const list = map.get(key) ?? []
    list.push(item)
    map.set(key, list)
  }
  return map
}

function getTodayStartParis(): Date {
  const formatter = new Intl.DateTimeFormat('fr-FR', {
    timeZone: 'Europe/Paris',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  })
  const parts = formatter.formatToParts(new Date())
  const getPart = (type: string) => parts.find((p) => p.type === type)?.value ?? '0'
  const todayStr = `${getPart('year')}-${getPart('month')}-${getPart('day')}`
  return new Date(`${todayStr}T00:00:00+02:00`)
}

function groupLabelFromKey(groupKey: string): string {
  const segments = groupKey.split('-')
  const paroisseSlug = segments[1]
  if (paroisseSlug && paroisseSlug !== 'all' && paroisseSlug !== 'new') {
    return paroisseSlug.charAt(0).toUpperCase() + paroisseSlug.slice(1).replace(/-/g, ' ')
  }
  return ''
}

export function NotificationsList({
  userId,
  initialItems,
  initialUnreadCount,
  initialNextCursor,
  initialFilter,
}: Props) {
  const [filter, setFilter] = useState<'all' | 'unread'>(initialFilter)

  const [items, setItems] = useState<Notification[]>(initialItems)
  const [nextCursor, setNextCursor] = useState<string | null>(initialNextCursor)
  const [loadingMore, setLoadingMore] = useState(false)
  const [readIds, setReadIds] = useState<Set<number>>(new Set())
  const [expandedGroups, setExpandedGroups] = useState<Set<string>>(new Set())
  const [unreadCount, setUnreadCount] = useState(initialUnreadCount)

  const observerRef = useRef<IntersectionObserver | null>(null)
  const loadMoreRef = useRef<HTMLDivElement | null>(null)
  const supabaseRef = useRef(createBrowserClient())
  const announcerRef = useRef<HTMLDivElement | null>(null)

  // Sync badge count on mount
  useEffect(() => {
    setCount(unreadCount)
  }, [unreadCount])

  // Realtime subscription
  useEffect(() => {
    const supabase = supabaseRef.current
    const channel = supabase.channel(
      `notifications-page:${userId}`,
    ) as unknown as RealtimeChannelLike
    channel
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'notifications',
          filter: `user_id=eq.${userId}`,
        },
        (payload) => {
          const newDoc = (payload as { new?: Notification }).new
          if (newDoc) {
            setItems((prev) => {
              if (prev.some((i) => i.id === newDoc.id)) return prev
              return [newDoc, ...prev]
            })
            setUnreadCount((c) => Math.min(c + 1, 99))
          }
        },
      )
      .on(
        'postgres_changes',
        {
          event: 'UPDATE',
          schema: 'public',
          table: 'notifications',
          filter: `user_id=eq.${userId}`,
        },
        (payload) => {
          const updated = (payload as { new?: Notification }).new
          if (updated?.read) {
            setItems((prev) => prev.map((i) => (i.id === updated.id ? { ...i, read: true } : i)))
            setUnreadCount((c) => Math.max(c - 1, 0))
          }
        },
      )
      .subscribe()

    return () => {
      void channel.unsubscribe()
    }
  }, [userId])

  // Infinite scroll
  const loadMore = useCallback(async () => {
    if (!nextCursor || loadingMore) return
    setLoadingMore(true)
    try {
      const url = new URL('/api/notifications', window.location.origin)
      url.searchParams.set('cursor', nextCursor)
      url.searchParams.set('limit', '20')
      if (filter === 'unread') url.searchParams.set('filter', 'unread')

      const res = await fetch(url.toString())
      if (!res.ok) throw new Error('Failed to load more')

      const data: {
        items: Notification[]
        nextCursor: string | null
        unreadCount: number
      } = await res.json()

      setItems((prev) => [...prev, ...data.items])
      setNextCursor(data.nextCursor)
      setUnreadCount(data.unreadCount)
    } catch {
      // Ignore: le bouton fallback permettra de réessayer.
    } finally {
      setLoadingMore(false)
    }
  }, [nextCursor, loadingMore, filter])

  useEffect(() => {
    if (!loadMoreRef.current) return
    observerRef.current = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          void loadMore()
        }
      },
      { rootMargin: '200px' },
    )
    observerRef.current.observe(loadMoreRef.current)
    return () => observerRef.current?.disconnect()
  }, [loadMore])

  // Mark as read
  const markRead = useCallback(
    async (id: number) => {
      if (readIds.has(id)) return
      setReadIds((prev) => new Set(prev).add(id))
      setItems((prev) => prev.map((item) => (item.id === id ? { ...item, read: true } : item)))
      setUnreadCount((c) => Math.max(c - 1, 0))

      try {
        await fetch(`/api/notifications/${String(id)}/read`, { method: 'POST' })
      } catch {
        // Optimistic update conservée; le prochain refresh serveur corrigera si besoin.
      }
    },
    [readIds],
  )

  // Mark all as read
  const markAllRead = useCallback(async () => {
    setItems((prev) => prev.map((item) => ({ ...item, read: true })))
    setUnreadCount(0)
    setCount(0)

    if (announcerRef.current) {
      announcerRef.current.textContent = 'Toutes les notifications ont été marquées comme lues.'
    }

    try {
      await fetch('/api/notifications/read-all', { method: 'POST' })
    } catch {
      // Optimistic update conservée; le prochain refresh serveur corrigera si besoin.
    }
  }, [])

  const handleFilterChange = useCallback((newFilter: 'all' | 'unread') => {
    setFilter(newFilter)
    const url = new URL(window.location.href)
    if (newFilter === 'all') {
      url.searchParams.delete('filter')
    } else {
      url.searchParams.set('filter', newFilter)
    }
    window.history.pushState({}, '', url.toString())
  }, [])

  // Grouped sections
  const sections = useMemo(() => {
    const visible = items.filter((item) => {
      if (readIds.has(item.id)) return false
      if (filter === 'unread' && item.read) return false
      return true
    })

    const todayStart = getTodayStartParis()
    const weekAgo = new Date(todayStart)
    weekAgo.setDate(weekAgo.getDate() - 7)

    const sections: { key: string; label: string; items: Notification[] }[] = []
    const today = visible.filter((i) => new Date(i.createdAt) >= todayStart)
    const thisWeek = visible.filter((i) => {
      const d = new Date(i.createdAt)
      return d < todayStart && d >= weekAgo
    })
    const older = visible.filter((i) => new Date(i.createdAt) < weekAgo)

    if (today.length) sections.push({ key: 'today', label: SECTION_LABELS.today, items: today })
    if (thisWeek.length)
      sections.push({ key: 'thisWeek', label: SECTION_LABELS.thisWeek, items: thisWeek })
    if (older.length) sections.push({ key: 'older', label: SECTION_LABELS.older, items: older })

    return sections
  }, [items, readIds, filter])

  const toggleGroup = useCallback((key: string) => {
    setExpandedGroups((prev) => {
      const next = new Set(prev)
      if (next.has(key)) next.delete(key)
      else next.add(key)
      return next
    })
  }, [])

  const totalVisible = sections.reduce((sum, s) => sum + s.items.length, 0)

  return (
    <section className="mx-auto max-w-3xl px-4 py-8">
      {/* Header */}
      <div className="mb-6 flex items-center justify-between">
        <h1 className="text-2xl font-semibold">Notifications</h1>
        {unreadCount > 0 ? (
          <button
            type="button"
            onClick={() => {
              void markAllRead()
            }}
            className="rounded-md bg-[var(--color-primary)] px-3 py-1.5 text-sm font-medium text-[var(--color-background)] transition-opacity hover:opacity-90 focus-visible:ring-2 focus-visible:ring-[var(--color-primary)] focus-visible:ring-offset-2 focus-visible:outline-none"
          >
            Tout marquer comme lu
          </button>
        ) : null}
      </div>

      {/* a11y live region for mark-all-read */}
      <div ref={announcerRef} aria-live="polite" aria-atomic="true" className="sr-only" />

      {/* Tabs */}
      <div className="mb-4 flex gap-2" role="tablist" aria-label="Filtrer les notifications">
        <button
          type="button"
          id={TAB_IDS.all}
          role="tab"
          aria-selected={filter === 'all'}
          aria-controls="tabpanel-all"
          onClick={() => {
            handleFilterChange('all')
          }}
          className={[
            'rounded-full px-4 py-1.5 text-sm font-medium transition-colors',
            'focus-visible:ring-2 focus-visible:ring-[var(--color-primary)] focus-visible:ring-offset-2 focus-visible:outline-none',
            filter === 'all'
              ? 'bg-[var(--color-primary)] text-[var(--color-background)]'
              : 'bg-muted hover:bg-muted/80 text-[var(--color-text-primary)]',
          ].join(' ')}
        >
          Toutes
        </button>
        <button
          type="button"
          id={TAB_IDS.unread}
          role="tab"
          aria-selected={filter === 'unread'}
          aria-controls="tabpanel-unread"
          onClick={() => {
            handleFilterChange('unread')
          }}
          className={[
            'rounded-full px-4 py-1.5 text-sm font-medium transition-colors',
            'focus-visible:ring-2 focus-visible:ring-[var(--color-primary)] focus-visible:ring-offset-2 focus-visible:outline-none',
            filter === 'unread'
              ? 'bg-[var(--color-primary)] text-[var(--color-background)]'
              : 'bg-muted hover:bg-muted/80 text-[var(--color-text-primary)]',
          ].join(' ')}
        >
          Non lues {unreadCount > 0 ? `(${String(unreadCount)})` : ''}
        </button>
      </div>

      {/* List */}
      <div
        id="tabpanel-all"
        role="tabpanel"
        aria-labelledby={TAB_IDS.all}
        hidden={filter !== 'all'}
      >
        {filter === 'all' && totalVisible === 0 ? (
          <NotificationsEmptyState />
        ) : (
          <ul className="space-y-6">
            {filter === 'all'
              ? sections.map((section) => {
                  const grouped = groupByKey(section.items)
                  return (
                    <li key={section.key}>
                      <h2 className="mb-2 text-sm font-semibold tracking-wide text-[var(--color-text-primary)]/60 uppercase">
                        {section.label}
                      </h2>
                      <ul className="space-y-1">
                        {Array.from(grouped.entries()).map(([groupKey, groupItems]) => {
                          if (groupItems.length >= 2 && !groupKey.startsWith('single-')) {
                            const isExpanded = expandedGroups.has(groupKey)
                            const [first] = groupItems
                            if (!first) return null
                            const groupLabel = groupLabelFromKey(groupKey)
                            return (
                              <li
                                key={groupKey}
                                className="rounded-lg border border-[var(--color-border)]"
                              >
                                <button
                                  type="button"
                                  aria-expanded={isExpanded}
                                  onClick={() => {
                                    toggleGroup(groupKey)
                                  }}
                                  className="hover:bg-muted/30 flex w-full items-center justify-between px-4 py-3 text-left transition-colors focus-visible:ring-2 focus-visible:ring-[var(--color-primary)] focus-visible:ring-offset-2 focus-visible:outline-none"
                                >
                                  <span className="text-sm font-medium">
                                    {groupItems.length} nouvelles {first.type}s
                                    {groupLabel ? ` — ${groupLabel}` : ''}
                                  </span>
                                  <span
                                    className="text-[var(--color-text-primary)]/60"
                                    aria-hidden="true"
                                  >
                                    {isExpanded ? '▼' : '▶'}
                                  </span>
                                </button>
                                {isExpanded ? (
                                  <ul className="space-y-1 px-2 pb-2">
                                    {groupItems.map((item) => (
                                      <li key={item.id}>
                                        <NotificationItem
                                          notification={item}
                                          onRead={(id) => {
                                            markRead(id).catch(() => undefined)
                                          }}
                                        />
                                      </li>
                                    ))}
                                  </ul>
                                ) : null}
                              </li>
                            )
                          }
                          return groupItems.map((item) => (
                            <li key={item.id}>
                              <NotificationItem
                                notification={item}
                                onRead={(id) => {
                                  markRead(id).catch(() => undefined)
                                }}
                              />
                            </li>
                          ))
                        })}
                      </ul>
                    </li>
                  )
                })
              : null}
          </ul>
        )}
      </div>

      <div
        id="tabpanel-unread"
        role="tabpanel"
        aria-labelledby={TAB_IDS.unread}
        hidden={filter !== 'unread'}
      >
        {filter === 'unread' && totalVisible === 0 ? (
          <NotificationsEmptyState />
        ) : (
          <ul className="space-y-6">
            {filter === 'unread'
              ? sections.map((section) => {
                  const grouped = groupByKey(section.items)
                  return (
                    <li key={section.key}>
                      <h2 className="mb-2 text-sm font-semibold tracking-wide text-[var(--color-text-primary)]/60 uppercase">
                        {section.label}
                      </h2>
                      <ul className="space-y-1">
                        {Array.from(grouped.entries()).map(([groupKey, groupItems]) => {
                          if (groupItems.length >= 2 && !groupKey.startsWith('single-')) {
                            const isExpanded = expandedGroups.has(groupKey)
                            const [first] = groupItems
                            if (!first) return null
                            const groupLabel = groupLabelFromKey(groupKey)
                            return (
                              <li
                                key={groupKey}
                                className="rounded-lg border border-[var(--color-border)]"
                              >
                                <button
                                  type="button"
                                  aria-expanded={isExpanded}
                                  onClick={() => {
                                    toggleGroup(groupKey)
                                  }}
                                  className="hover:bg-muted/30 flex w-full items-center justify-between px-4 py-3 text-left transition-colors focus-visible:ring-2 focus-visible:ring-[var(--color-primary)] focus-visible:ring-offset-2 focus-visible:outline-none"
                                >
                                  <span className="text-sm font-medium">
                                    {groupItems.length} nouvelles {first.type}s
                                    {groupLabel ? ` — ${groupLabel}` : ''}
                                  </span>
                                  <span
                                    className="text-[var(--color-text-primary)]/60"
                                    aria-hidden="true"
                                  >
                                    {isExpanded ? '▼' : '▶'}
                                  </span>
                                </button>
                                {isExpanded ? (
                                  <ul className="space-y-1 px-2 pb-2">
                                    {groupItems.map((item) => (
                                      <li key={item.id}>
                                        <NotificationItem
                                          notification={item}
                                          onRead={(id) => {
                                            markRead(id).catch(() => undefined)
                                          }}
                                        />
                                      </li>
                                    ))}
                                  </ul>
                                ) : null}
                              </li>
                            )
                          }
                          return groupItems.map((item) => (
                            <li key={item.id}>
                              <NotificationItem
                                notification={item}
                                onRead={(id) => {
                                  markRead(id).catch(() => undefined)
                                }}
                              />
                            </li>
                          ))
                        })}
                      </ul>
                    </li>
                  )
                })
              : null}
          </ul>
        )}
      </div>

      {/* Load more trigger */}
      {nextCursor ? (
        <div ref={loadMoreRef} className="mt-6 flex justify-center">
          {loadingMore ? (
            <div className="bg-muted h-8 w-32 animate-pulse rounded" aria-busy="true" />
          ) : (
            <button
              type="button"
              onClick={() => {
                void loadMore()
              }}
              className="text-sm text-[var(--color-primary)] hover:underline focus-visible:ring-2 focus-visible:ring-[var(--color-primary)] focus-visible:ring-offset-2 focus-visible:outline-none"
            >
              Charger plus
            </button>
          )}
        </div>
      ) : null}
    </section>
  )
}
