import { describe, it, expect } from 'vitest'
import { shouldKeepBackup, getBackupsToDelete, getAuthBackupsToDelete } from '@/lib/backup/rotation'

describe('shouldKeepBackup', () => {
  it('keeps backups from the last 7 days', () => {
    const now = new Date('2026-05-13T12:00:00Z')
    expect(shouldKeepBackup('2026-05-13', now)).toBe(true) // today
    expect(shouldKeepBackup('2026-05-12', now)).toBe(true) // yesterday
    expect(shouldKeepBackup('2026-05-07', now)).toBe(true) // 6 days ago
    expect(shouldKeepBackup('2026-05-06', now)).toBe(false) // 7 days ago
  })

  it('keeps Saturday backups for the last 4 weeks', () => {
    const now = new Date('2026-05-13T12:00:00Z') // Wednesday
    // Saturday May 9 = 4 days ago → keep
    expect(shouldKeepBackup('2026-05-09', now)).toBe(true)
    // Saturday May 2 = 11 days ago → keep
    expect(shouldKeepBackup('2026-05-02', now)).toBe(true)
    // Saturday Apr 25 = 18 days ago → keep
    expect(shouldKeepBackup('2026-04-25', now)).toBe(true)
    // Saturday Apr 18 = 25 days ago → keep
    expect(shouldKeepBackup('2026-04-18', now)).toBe(true)
    // Saturday Apr 11 = 32 days ago → too old
    expect(shouldKeepBackup('2026-04-11', now)).toBe(false)
  })

  it('keeps 1st-of-month backups for 12 months', () => {
    const now = new Date('2026-05-13T12:00:00Z')
    expect(shouldKeepBackup('2026-05-01', now)).toBe(true)
    expect(shouldKeepBackup('2026-01-01', now)).toBe(true)
    expect(shouldKeepBackup('2025-06-01', now)).toBe(true)
    expect(shouldKeepBackup('2025-05-01', now)).toBe(false) // 12+ months
  })

  it('keeps future backups by default', () => {
    const now = new Date('2026-05-13T12:00:00Z')
    expect(shouldKeepBackup('2026-05-14', now)).toBe(true)
  })
})

describe('getBackupsToDelete', () => {
  it('returns files that should not be kept', () => {
    const now = new Date('2026-05-13T12:00:00Z')
    const files = [
      '2026-05-13.sql.gz.gpg', // today → keep
      '2026-05-06.sql.gz.gpg', // 7 days ago → delete
      '2026-05-02.sql.gz.gpg', // Saturday → keep
      '2026-04-18.sql.gz.gpg', // Saturday 4w ago → keep
      '2026-04-11.sql.gz.gpg', // Saturday >4w → delete
      'random-file.txt', // no date → keep (don't touch)
    ]

    const toDelete = getBackupsToDelete(files, now)
    expect(toDelete).toContain('2026-05-06.sql.gz.gpg')
    expect(toDelete).toContain('2026-04-11.sql.gz.gpg')
    expect(toDelete).not.toContain('2026-05-13.sql.gz.gpg')
    expect(toDelete).not.toContain('2026-05-02.sql.gz.gpg')
    expect(toDelete).not.toContain('random-file.txt')
  })
})

describe('getAuthBackupsToDelete', () => {
  it('deletes backups older than 30 days', () => {
    const now = new Date('2026-05-13T12:00:00Z')
    const files = [
      '2026-05-13.json.gz.gpg', // today → keep
      '2026-04-14.json.gz.gpg', // 29 days ago → keep
      '2026-04-13.json.gz.gpg', // 30 days ago → delete
      '2026-03-01.json.gz.gpg', // old → delete
      'no-date.txt', // no date → keep
    ]
    const toDelete = getAuthBackupsToDelete(files, now)
    expect(toDelete).toContain('2026-04-13.json.gz.gpg')
    expect(toDelete).toContain('2026-03-01.json.gz.gpg')
    expect(toDelete).not.toContain('2026-05-13.json.gz.gpg')
    expect(toDelete).not.toContain('2026-04-14.json.gz.gpg')
    expect(toDelete).not.toContain('no-date.txt')
  })
})
