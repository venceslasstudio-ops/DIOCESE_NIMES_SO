import { getPayload } from 'payload'
import config from '@payload-config'

import { getCurrentUser } from '@/lib/auth/getCurrentUser'
import { SettingsShell } from '@/components/parametres/settings-shell'
import { normalizePrivacyPrefs, type PrivacyPrefs } from '@/lib/privacy/privacy-schema'
import { PrivacySettingsClient } from './privacy-settings-client'

export const metadata = {
  title: 'Confidentialité — Paramètres',
}

interface BlockedItem {
  id: number
  blockedUserId: number | null
  name: string
  photoUrl?: string | null
  photoSaintSlug?: string | null
  reason?: string | null
  note?: string | null
  createdAt?: string | null
}

async function getInitialData(): Promise<{
  prefs: PrivacyPrefs
  blocked: BlockedItem[]
  paroisseNom: string | null
  acceptedCguVersion: string | null
  acceptedConfidentialiteVersion: string | null
}> {
  const user = await getCurrentUser()
  if (!user) {
    return {
      prefs: normalizePrivacyPrefs(null),
      blocked: [],
      paroisseNom: null,
      acceptedCguVersion: null,
      acceptedConfidentialiteVersion: null,
    }
  }

  const prefs = normalizePrivacyPrefs(user.privacyPrefs)

  let paroisseNom: string | null = null
  if (typeof user.paroisse === 'object' && user.paroisse !== null) {
    paroisseNom = user.paroisse.nom
  }

  // Fetch first page of blocked users (SSR)
  let blocked: BlockedItem[] = []
  try {
    const payload = await getPayload({ config })
    const { docs } = await payload.find({
      collection: 'blocked-users',
      where: { user: { equals: user.id } },
      limit: 20,
      depth: 1,
      sort: '-createdAt',
      overrideAccess: true,
    })
    blocked = docs.map((doc) => {
      const d = doc as {
        id: number
        blocked:
          | number
          | { id: number; nom?: string; photoUrl?: string | null; photoSaintSlug?: string | null }
          | null
        reason?: string | null
        note?: string | null
        createdAt?: string | null
      }
      const blockedUser = typeof d.blocked === 'object' && d.blocked !== null ? d.blocked : null
      return {
        id: d.id,
        blockedUserId: blockedUser?.id ?? (typeof d.blocked === 'number' ? d.blocked : null),
        name: blockedUser?.nom ?? 'Utilisateur inconnu',
        photoUrl: blockedUser?.photoUrl ?? null,
        photoSaintSlug: blockedUser?.photoSaintSlug ?? null,
        reason: d.reason ?? null,
        note: d.note ?? null,
        createdAt: d.createdAt ?? null,
      }
    })
  } catch {
    // ignore
  }

  return {
    prefs,
    blocked,
    paroisseNom,
    acceptedCguVersion: user.acceptedCguVersion ?? null,
    acceptedConfidentialiteVersion: user.acceptedConfidentialiteVersion ?? null,
  }
}

export default async function ConfidentialitePage() {
  const { prefs, blocked, paroisseNom, acceptedCguVersion, acceptedConfidentialiteVersion } =
    await getInitialData()

  return (
    <SettingsShell
      title="Confidentialité"
      subtitle="Visibilité du profil, messagerie, blocages et consentements"
    >
      <PrivacySettingsClient
        initialPrefs={prefs}
        initialBlocked={blocked}
        paroisseNom={paroisseNom}
        acceptedCguVersion={acceptedCguVersion}
        acceptedConfidentialiteVersion={acceptedConfidentialiteVersion}
      />
    </SettingsShell>
  )
}
