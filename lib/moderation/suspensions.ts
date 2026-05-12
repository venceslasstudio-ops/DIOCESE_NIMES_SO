export function isCurrentlySuspended(suspendedUntil: string | null | undefined): boolean {
  if (!suspendedUntil) return false
  return new Date(suspendedUntil) > new Date()
}
