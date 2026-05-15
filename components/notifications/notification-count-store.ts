'use client'

import { createBrowserClient } from '@/lib/supabase/client'

type Listener = () => void

interface RealtimeChannelLike {
  on(
    event: 'postgres_changes',
    filter: { event: string; schema: string; table: string; filter: string },
    callback: (payload: unknown) => void,
  ): RealtimeChannelLike
  subscribe(): RealtimeChannelLike
  unsubscribe(): Promise<unknown>
}

interface NotificationCountStore {
  count: number
  plus: boolean
  listeners: Set<Listener>
  intervalId: ReturnType<typeof setInterval> | null
  channel: RealtimeChannelLike | null
  subscribedUserId: string | null
  supabase: ReturnType<typeof createBrowserClient> | null
}

const store: NotificationCountStore = {
  count: 0,
  plus: false,
  listeners: new Set(),
  intervalId: null,
  channel: null,
  subscribedUserId: null,
  supabase: null,
}

function getSupabase() {
  store.supabase ??= createBrowserClient()
  return store.supabase
}

function notify() {
  for (const cb of store.listeners) {
    cb()
  }
}

async function fetchCount(): Promise<void> {
  try {
    const res = await fetch('/api/notifications/unread-count', {
      credentials: 'same-origin',
    })
    if (!res.ok) return
    const data: { unreadCount: number; plus?: boolean } = await res.json()
    if (data.unreadCount !== store.count || !!data.plus !== store.plus) {
      store.count = data.unreadCount
      store.plus = !!data.plus
      notify()
    }
  } catch {
    // Silencieux — polling continuera
  }
}

function startPolling() {
  if (store.intervalId) return
  void fetchCount()
  store.intervalId = setInterval(() => {
    void fetchCount()
  }, 60_000)
}

function stopPolling() {
  if (store.intervalId) {
    clearInterval(store.intervalId)
    store.intervalId = null
  }
}

function startRealtime(userId: string) {
  if (store.channel && store.subscribedUserId === userId) return
  stopRealtime()

  const supabase = getSupabase()
  const channel = supabase.channel(`notifications:user-${userId}`) as unknown as RealtimeChannelLike
  store.channel = channel
    .on(
      'postgres_changes',
      {
        event: 'INSERT',
        schema: 'public',
        table: 'notifications',
        filter: `user_id=eq.${userId}`,
      },
      () => {
        store.count = Math.min(store.count + 1, 99)
        store.plus = store.count > 99
        notify()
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
        const newDoc = (payload as { new?: { read?: boolean } }).new
        if (newDoc?.read) {
          store.count = Math.max(store.count - 1, 0)
          store.plus = store.count > 99
          notify()
        }
      },
    )
    .subscribe()

  store.subscribedUserId = userId
}

function stopRealtime() {
  if (store.channel) {
    void store.channel.unsubscribe()
    store.channel = null
    store.subscribedUserId = null
  }
}

let cachedSnapshot: { count: number; plus: boolean } = { count: 0, plus: false }

function refreshSnapshot() {
  if (cachedSnapshot.count !== store.count || cachedSnapshot.plus !== store.plus) {
    cachedSnapshot = { count: store.count, plus: store.plus }
  }
}

export function getSnapshot(): { count: number; plus: boolean } {
  refreshSnapshot()
  return cachedSnapshot
}

export function subscribe(listener: Listener): () => void {
  store.listeners.add(listener)
  startPolling()

  return () => {
    store.listeners.delete(listener)
    if (store.listeners.size === 0) {
      stopPolling()
      stopRealtime()
    }
  }
}

export function initStore(userId: string): void {
  startPolling()
  startRealtime(userId)
}

export function teardownStore(): void {
  stopPolling()
  stopRealtime()
}

export function bumpCount() {
  store.count = Math.min(store.count + 1, 99)
  store.plus = store.count > 99
  notify()
}

export function setCount(count: number, plus = false) {
  store.count = count
  store.plus = plus
  notify()
}
