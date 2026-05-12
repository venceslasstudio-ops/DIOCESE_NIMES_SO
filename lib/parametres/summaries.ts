import 'server-only'

import { unstable_cache } from 'next/cache'
import { getPayload } from 'payload'
import config from '@payload-config'

import type { Paroisse } from '@/payload-types'
import { getDefaultNotifPrefs } from '@/lib/notifications/notif-prefs-schema'
import { migrateAppearancePrefs } from '@/lib/appearance/schema'
import { normalizePrivacyPrefs } from '@/lib/privacy/privacy-schema'

/* ─── Types ─── */

export interface ProfileSummary {
  hasPhoto: boolean
  isVerified: boolean
  paroisseNom: string | null
  bioLength: number
}

export interface NotificationsSummary {
  pushEnabled: boolean
  digestEnabled: boolean
  activeTypes: number
}

export interface AppearanceSummary {
  theme: 'light' | 'dark' | 'auto'
  textSize: number
}

export interface CalendarsSummary {
  subscribedCount: number
}

export interface PrivacySummary {
  profileVisibility: string
  receiveMessages: boolean
}

/* ─── Helpers ─── */

function getParoisseNom(p: number | Paroisse | null | undefined): string | null {
  if (!p || typeof p === 'number') return null
  return p.nom
}

function countActiveTypes(notifPrefs: unknown): number {
  if (!notifPrefs || typeof notifPrefs !== 'object') return 0
  const prefs = notifPrefs as Record<string, unknown>
  const byType = prefs.byType as
    | Record<string, { push?: boolean; email?: boolean; inApp?: boolean }>
    | undefined
  if (!byType || typeof byType !== 'object') return 0
  let count = 0
  for (const channels of Object.values(byType)) {
    // eslint-disable-next-line @typescript-eslint/no-unnecessary-condition -- runtime defensive against malformed data
    if (typeof channels === 'object' && channels != null) {
      if (channels.push || channels.email || channels.inApp) count++
    }
  }
  return count
}

function isPushEnabled(notifPrefs: unknown): boolean {
  if (!notifPrefs || typeof notifPrefs !== 'object') return false
  const prefs = notifPrefs as Record<string, unknown>
  const byType = prefs.byType as Record<string, { push?: boolean }> | undefined
  if (!byType) return false
  return Object.values(byType).some((c) => c.push === true)
}

/* ─── Cached getters ─── */

export const getProfileSummary = unstable_cache(
  async (userId: number): Promise<ProfileSummary> => {
    try {
      const payload = await getPayload({ config })
      const { docs } = await payload.find({
        collection: 'utilisateurs',
        where: { id: { equals: userId } },
        limit: 1,
        depth: 1,
        overrideAccess: false,
      })
      const user = docs[0]
      if (!user) {
        return { hasPhoto: false, isVerified: false, paroisseNom: null, bioLength: 0 }
      }
      return {
        hasPhoto: !!(user.photoUrl ?? user.photoSaintSlug),
        isVerified: user.verifie ?? false,
        paroisseNom: getParoisseNom(user.paroisse),
        bioLength: (user.bio ?? '').length,
      }
    } catch {
      return { hasPhoto: false, isVerified: false, paroisseNom: null, bioLength: 0 }
    }
  },
  ['parametres-summary', 'profile'],
  { tags: ['parametres-summary'], revalidate: 30 },
)

export const getNotificationsSummary = unstable_cache(
  async (userId: number): Promise<NotificationsSummary> => {
    try {
      const payload = await getPayload({ config })
      const { docs } = await payload.find({
        collection: 'utilisateurs',
        where: { id: { equals: userId } },
        limit: 1,
        depth: 0,
        overrideAccess: false,
      })
      const user = docs[0]
      if (!user) {
        return { pushEnabled: false, digestEnabled: false, activeTypes: 0 }
      }
      const notifPrefs = user.notifPrefs ?? getDefaultNotifPrefs()
      const digestObj = (notifPrefs as Record<string, unknown>).digestEmail as
        | { enabled?: boolean }
        | undefined
      return {
        pushEnabled: isPushEnabled(notifPrefs),
        digestEnabled: digestObj?.enabled === true || user.emailDigestOptIn === true,
        activeTypes: countActiveTypes(notifPrefs),
      }
    } catch {
      return { pushEnabled: false, digestEnabled: false, activeTypes: 0 }
    }
  },
  ['parametres-summary', 'notifications'],
  { tags: ['parametres-summary'], revalidate: 30 },
)

export const getAppearanceSummary = unstable_cache(
  async (userId: number): Promise<AppearanceSummary> => {
    try {
      const payload = await getPayload({ config })
      const { docs } = await payload.find({
        collection: 'utilisateurs',
        where: { id: { equals: userId } },
        limit: 1,
        depth: 0,
        overrideAccess: false,
      })
      const user = docs[0]
      if (!user) return { theme: 'auto', textSize: 16 }
      const prefs = migrateAppearancePrefs(user.appearancePrefs)
      return { theme: prefs.theme, textSize: prefs.textSize }
    } catch {
      return { theme: 'auto', textSize: 16 }
    }
  },
  ['parametres-summary', 'appearance'],
  { tags: ['parametres-summary'], revalidate: 30 },
)

export const getCalendarsSummary = unstable_cache(
  async (_userId: number): Promise<CalendarsSummary> => {
    // Story 6.5 not yet implemented — return defaults
    await Promise.resolve()
    return { subscribedCount: 0 }
  },
  ['parametres-summary', 'calendars'],
  { tags: ['parametres-summary'], revalidate: 30 },
)

export const getPrivacySummary = unstable_cache(
  async (userId: number): Promise<PrivacySummary> => {
    try {
      const payload = await getPayload({ config })
      const { docs } = await payload.find({
        collection: 'utilisateurs',
        where: { id: { equals: userId } },
        limit: 1,
        depth: 0,
        overrideAccess: false,
      })
      const user = docs[0]
      if (!user) {
        return { profileVisibility: 'paroisse', receiveMessages: true }
      }
      const prefs = normalizePrivacyPrefs(user.privacyPrefs)
      return {
        profileVisibility: prefs.profileVisibility,
        receiveMessages: prefs.messageFromWhom !== 'nobody',
      }
    } catch {
      return { profileVisibility: 'paroisse', receiveMessages: true }
    }
  },
  ['parametres-summary', 'privacy'],
  { tags: ['parametres-summary'], revalidate: 30 },
)
