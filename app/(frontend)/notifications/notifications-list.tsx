'use client'

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { toast } from 'sonner'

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
  initialTotalCount: number
  initialNextCursor: string | null
  initialFilter: 'all' | 'unread'
}

const SECTION_LABELS = {
  today: "Aujourd'hui",
  thisWeek: 'Cette semaine',
  older: 'Plus ancien',
}

/** Group items with same groupKey (if >1 and not single-* prefix). */
function groupByKey(items: Notification[]): { key: string; items: Notification[] }[] {
  const map = new Map<string, Notification[]>()
  const order: string[] = []
  for (const item of items) {
    const key = item.groupKey ?? `single-${String(item.id)}`
    if (!map.has(key)) {
      map.set(key, [])
      order.push(key)
    }
    const list = map.get(key)
    if (list) list.push(item)
  }
  return order.map((key) => ({ key, items: map.get(key) ?? [] }))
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

export function NotificationsList({
  userId,
  initialItems,
  initialUnreadCount,
  initialTotalCount,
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
  const [totalCount, setTotalCount] = useState(initialTotalCount)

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
            setTotalCount((c) => c + 1)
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
      // Ignore: bouton fallback permettra de réessayer.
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

  // Mark single item as read — optimistic + revert on error
  const markRead = useCallback(
    async (id: number) => {
      if (readIds.has(id)) return
      // L'id sert d'Idempotency-Key naturelle : marquer 2× le même n'a aucun effet.
      const idemKey = `notif-read-${String(id)}`

      setReadIds((prev) => new Set(prev).add(id))
      setItems((prev) => prev.map((item) => (item.id === id ? { ...item, read: true } : item)))
      setUnreadCount((c) => Math.max(c - 1, 0))

      try {
        const res = await fetch(`/api/notifications/${String(id)}/read`, {
          method: 'POST',
          headers: { 'Idempotency-Key': idemKey },
        })
        if (!res.ok) throw new Error(`HTTP ${String(res.status)}`)
      } catch {
        // Revert : enlève l'id du Set des lues + restaure le compteur.
        setReadIds((prev) => {
          const next = new Set(prev)
          next.delete(id)
          return next
        })
        setItems((prev) => prev.map((item) => (item.id === id ? { ...item, read: false } : item)))
        setUnreadCount((c) => c + 1)
        toast.error('Impossible de marquer comme lue — réessayez dans un instant.')
      }
    },
    [readIds],
  )

  // Mark all as read — optimistic + revert on error
  const markAllRead = useCallback(async () => {
    const previousItems = items
    const previousUnread = unreadCount

    setItems((prev) => prev.map((item) => ({ ...item, read: true })))
    setUnreadCount(0)
    setCount(0)

    if (announcerRef.current) {
      announcerRef.current.textContent = 'Toutes les notifications ont été marquées comme lues.'
    }

    try {
      const res = await fetch('/api/notifications/read-all', {
        method: 'POST',
        headers: { 'Idempotency-Key': `notif-read-all-${String(Date.now())}` },
      })
      if (!res.ok) throw new Error(`HTTP ${String(res.status)}`)
    } catch {
      setItems(previousItems)
      setUnreadCount(previousUnread)
      setCount(previousUnread)
      toast.error('Action impossible — vérifiez votre connexion.')
    }
  }, [items, unreadCount])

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

  const toggleGroup = useCallback((key: string) => {
    setExpandedGroups((prev) => {
      const next = new Set(prev)
      if (next.has(key)) next.delete(key)
      else next.add(key)
      return next
    })
  }, [])

  // Build temporal sections
  const sections = useMemo(() => {
    const visible = items.filter((item) => {
      if (readIds.has(item.id)) return false
      if (filter === 'unread' && item.read) return false
      return true
    })

    const todayStart = getTodayStartParis()
    const weekAgo = new Date(todayStart)
    weekAgo.setDate(weekAgo.getDate() - 7)

    const result: { key: string; label: string; items: Notification[] }[] = []
    const today = visible.filter((i) => new Date(i.createdAt) >= todayStart)
    const thisWeek = visible.filter((i) => {
      const d = new Date(i.createdAt)
      return d < todayStart && d >= weekAgo
    })
    const older = visible.filter((i) => new Date(i.createdAt) < weekAgo)

    if (today.length) result.push({ key: 'today', label: SECTION_LABELS.today, items: today })
    if (thisWeek.length)
      result.push({ key: 'thisWeek', label: SECTION_LABELS.thisWeek, items: thisWeek })
    if (older.length) result.push({ key: 'older', label: SECTION_LABELS.older, items: older })

    return result
  }, [items, readIds, filter])

  const totalVisible = sections.reduce((sum, s) => sum + s.items.length, 0)
  const displayTotal = filter === 'all' ? totalCount : unreadCount

  return (
    <>
      {/* a11y live region */}
      <div ref={announcerRef} aria-live="polite" aria-atomic="true" className="sr-only" />

      {/* Chips row */}
      <div
        style={{ display: 'flex', gap: 4, padding: '6px 16px 8px' }}
        role="tablist"
        aria-label="Filtrer les notifications"
      >
        <button
          type="button"
          role="tab"
          aria-selected={filter === 'all'}
          onClick={() => {
            handleFilterChange('all')
          }}
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            padding: '5px 12px',
            borderRadius: 'var(--r-pill)',
            fontSize: 12.5,
            fontWeight: 500,
            cursor: 'pointer',
            border: `1px solid ${filter === 'all' ? 'var(--c-secondary)' : 'var(--c-border)'}`,
            background: filter === 'all' ? 'var(--c-secondary)' : 'transparent',
            color: filter === 'all' ? 'var(--c-neutral-50)' : 'var(--c-text-muted)',
            transition: 'all .15s',
          }}
        >
          Toutes · {displayTotal}
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={filter === 'unread'}
          onClick={() => {
            handleFilterChange('unread')
          }}
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            padding: '5px 12px',
            borderRadius: 'var(--r-pill)',
            fontSize: 12.5,
            fontWeight: 500,
            cursor: 'pointer',
            border: `1px solid ${filter === 'unread' ? 'var(--c-secondary)' : 'var(--c-border)'}`,
            background: filter === 'unread' ? 'var(--c-secondary)' : 'transparent',
            color: filter === 'unread' ? 'var(--c-neutral-50)' : 'var(--c-text-muted)',
            transition: 'all .15s',
          }}
        >
          Non lues · {unreadCount}
        </button>

        {/* Client-side mark-all-read */}
        {unreadCount > 0 ? (
          <button
            type="button"
            onClick={() => {
              void markAllRead()
            }}
            style={{
              marginLeft: 'auto',
              fontSize: 12,
              color: 'var(--c-secondary)',
              background: 'transparent',
              border: 'none',
              cursor: 'pointer',
              padding: '5px 0',
              flexShrink: 0,
            }}
          >
            Tout lu
          </button>
        ) : null}
      </div>

      {/* Content */}
      <div style={{ paddingBottom: 90 }}>
        {totalVisible === 0 ? (
          <NotificationsEmptyState />
        ) : (
          sections.map((section, sectionIndex) => {
            const grouped = groupByKey(section.items)
            return (
              <div key={section.key}>
                {/* Section micro-label */}
                <div
                  className="micro"
                  style={{
                    padding: sectionIndex === 0 ? '8px 16px 6px' : '14px 16px 6px',
                    fontSize: 11,
                    fontWeight: 600,
                    textTransform: 'uppercase' as const,
                    letterSpacing: '0.06em',
                    color: 'var(--c-text-faint)',
                  }}
                >
                  {section.label}
                </div>

                {/* Notification items */}
                {grouped.map(({ key: groupKey, items: groupItems }) => {
                  const isSingle = groupKey.startsWith('single-') || groupItems.length < 2
                  const first = groupItems[0]
                  if (!first) return null

                  if (isSingle) {
                    return (
                      <NotificationItem
                        key={groupKey}
                        notification={first}
                        onRead={(id) => {
                          void markRead(id)
                        }}
                      />
                    )
                  }

                  // Grouped: show first item + "Voir les N…" button
                  const isExpanded = expandedGroups.has(groupKey)
                  return (
                    <div key={groupKey}>
                      <NotificationItem
                        notification={first}
                        onRead={(id) => {
                          void markRead(id)
                        }}
                        groupCount={isExpanded ? undefined : groupItems.length}
                        onExpandGroup={() => {
                          toggleGroup(groupKey)
                        }}
                      />
                      {isExpanded
                        ? groupItems.slice(1).map((item) => (
                            <NotificationItem
                              key={item.id}
                              notification={item}
                              onRead={(id) => {
                                void markRead(id)
                              }}
                            />
                          ))
                        : null}
                    </div>
                  )
                })}
              </div>
            )
          })
        )}

        {/* Infinite scroll sentinel */}
        {nextCursor ? (
          <div
            ref={loadMoreRef}
            style={{ display: 'flex', justifyContent: 'center', padding: '16px 0' }}
          >
            {loadingMore ? (
              <div
                style={{
                  height: 32,
                  width: 128,
                  borderRadius: 6,
                  background: 'var(--c-neutral-100)',
                  animation: 'pulse 1.5s ease-in-out infinite',
                }}
                aria-busy="true"
              />
            ) : (
              <button
                type="button"
                onClick={() => {
                  void loadMore()
                }}
                style={{
                  fontSize: 13,
                  color: 'var(--c-secondary)',
                  background: 'transparent',
                  border: 'none',
                  cursor: 'pointer',
                }}
              >
                Charger plus
              </button>
            )}
          </div>
        ) : null}
      </div>
    </>
  )
}
