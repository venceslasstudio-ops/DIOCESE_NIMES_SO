const WARNING_THRESHOLD = 3
const SUSPENSION_HOURS = 24

export function shouldAutoSuspend(warningsCount: number): boolean {
  return warningsCount >= WARNING_THRESHOLD
}

export function computeSuspensionEnd(): Date {
  return new Date(Date.now() + SUSPENSION_HOURS * 60 * 60 * 1000)
}
