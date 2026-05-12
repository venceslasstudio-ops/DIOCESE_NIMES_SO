import { describe, it, expect } from 'vitest'

import { buildExportFiles, buildReadme } from '@/lib/account/build-export-zip'
import type { CollectedUserData } from '@/lib/account/collect-user-data'

const mockData: CollectedUserData = {
  profile: { id: 1, nom: 'Jean', email: 'jean@test.fr' },
  annonces: [{ id: 101, titre: 'Annonce A' }],
  commentaires: [{ id: 201, contenu: 'Super' }],
  reactions: [{ id: 301, emoji: '❤️' }],
  intentions: [{ id: 401, texte: 'Prière' }],
  inscriptions: [{ id: 501 }],
  missions: [{ id: 601 }],
  messages: [{ id: 701, direction: 'sent', content: 'Salut' }],
  notifications: [{ id: 801 }],
  auditLogs: [{ id: 901 }],
  blockedUsers: [{ id: 1001 }],
  calendarTokens: [{ id: 1101 }],
  preferences: { notifPrefs: { annonces: true } },
  consents: { acceptedCguVersion: '1.0' },
  newsletter: { subscribed: true },
}

describe('build-export-zip', () => {
  it('builds README with userId and timestamp', () => {
    const readme = buildReadme('user-42', '2026-05-11T10:00:00Z')
    expect(readme).toContain('user-42')
    expect(readme).toContain('2026-05-11T10:00:00Z')
    expect(readme).toContain('RGPD')
  })

  it('builds export files map', () => {
    const files = buildExportFiles('user-42', mockData)
    expect(files.has('README.txt')).toBe(true)
    expect(files.has('profile.json')).toBe(true)
    expect(files.has('preferences.json')).toBe(true)
    expect(files.has('consents.json')).toBe(true)
    expect(files.has('notifications.json')).toBe(true)
    expect(files.has('audit-log.json')).toBe(true)
    expect(files.has('inscriptions.json')).toBe(true)
    expect(files.has('missions.json')).toBe(true)
    expect(files.has('intentions.json')).toBe(true)
    expect(files.has('reactions.json')).toBe(true)
    expect(files.has('blocked-users.json')).toBe(true)
    expect(files.has('calendar-tokens.json')).toBe(true)
    expect(files.has('annonces/101.json')).toBe(true)
    expect(files.has('commentaires/201.json')).toBe(true)
    expect(files.has('messages/thread-unknown.json')).toBe(true)

    const profile = JSON.parse(files.get('profile.json')!)
    expect(profile.nom).toBe('Jean')

    const readme = files.get('README.txt')!
    expect(readme).toContain('user-42')
    expect(readme).toContain('RGPD')
  })
})
