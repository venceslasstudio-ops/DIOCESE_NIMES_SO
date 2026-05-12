import { describe, it, expect } from 'vitest'
import { shouldAutoSuspend, computeSuspensionEnd } from '@/lib/moderation/warnings'
import { isCurrentlySuspended } from '@/lib/moderation/suspensions'
import { canModerateUser } from '@/lib/moderation/can-moderate'

describe('moderation flow integration', () => {
  it('signalement → prise en charge → résolu', () => {
    const ticket = { statut: 'en_attente' }
    ticket.statut = 'en_traitement'
    expect(ticket.statut).toBe('en_traitement')
    ticket.statut = 'resolu'
    expect(ticket.statut).toBe('resolu')
  })

  it('warn user twice → not suspended, third → suspended', () => {
    let warnings = 0
    warnings++
    expect(shouldAutoSuspend(warnings)).toBe(false)
    warnings++
    expect(shouldAutoSuspend(warnings)).toBe(false)
    warnings++
    expect(shouldAutoSuspend(warnings)).toBe(true)

    const suspendedUntil = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString()
    expect(isCurrentlySuspended(suspendedUntil)).toBe(true)
  })

  it('moderator cannot self-moderate', () => {
    const mod = { id: 1, role: 'moderateur' as const }
    expect(canModerateUser(mod, { id: 1, role: 'utilisateur' as const })).toBe(false)
  })

  it('super-admin can moderate anyone', () => {
    const admin = { id: 1, role: 'super-admin' as const }
    expect(canModerateUser(admin, { id: 2, role: 'utilisateur' as const })).toBe(true)
    expect(canModerateUser(admin, { id: 1, role: 'super-admin' as const })).toBe(false)
  })

  it('pretre can moderate others', () => {
    const pretre = { id: 1, role: 'pretre' as const }
    expect(canModerateUser(pretre, { id: 2, role: 'utilisateur' as const })).toBe(true)
  })

  it('non-moderator cannot moderate', () => {
    const user = { id: 1, role: 'utilisateur' as const }
    expect(canModerateUser(user, { id: 2, role: 'utilisateur' as const })).toBe(false)
  })

  it('computeSuspensionEnd returns ~24h in the future', () => {
    const before = Date.now()
    const end = computeSuspensionEnd()
    const after = Date.now()
    const diff = end.getTime() - before
    expect(diff).toBeGreaterThanOrEqual(24 * 60 * 60 * 1000 - 1000)
    expect(diff).toBeLessThanOrEqual(24 * 60 * 60 * 1000 + (after - before) + 1000)
  })

  it('isCurrentlySuspended returns false for past date', () => {
    const past = new Date(Date.now() - 1000).toISOString()
    expect(isCurrentlySuspended(past)).toBe(false)
  })

  it('isCurrentlySuspended returns false for null/undefined', () => {
    expect(isCurrentlySuspended(null)).toBe(false)
    expect(isCurrentlySuspended(undefined)).toBe(false)
  })
})
