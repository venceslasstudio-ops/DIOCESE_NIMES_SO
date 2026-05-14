export interface Semver {
  major: number
  minor: number
  patch: number
}

export function parseSemver(v: string): Semver {
  const parts = v.split('.').map((p) => {
    const n = Number(p)
    return Number.isNaN(n) || p === '' ? null : n
  })
  if (parts.length !== 3 || parts.some((n) => n === null || Number.isNaN(n))) {
    throw new Error(`Format semver invalide : ${v} (attendu X.Y.Z)`)
  }
  const [major, minor, patch] = parts as [number, number, number]
  return { major, minor, patch }
}

export function compareSemver(a: Semver, b: Semver): -1 | 0 | 1 {
  if (a.major !== b.major) return a.major > b.major ? 1 : -1
  if (a.minor !== b.minor) return a.minor > b.minor ? 1 : -1
  if (a.patch !== b.patch) return a.patch > b.patch ? 1 : -1
  return 0
}

export function majorBumped(
  acceptedVersion: string | null | undefined,
  currentVersion: string,
): boolean {
  if (!acceptedVersion) return true
  try {
    const accepted = parseSemver(acceptedVersion)
    const current = parseSemver(currentVersion)
    return current.major > accepted.major
  } catch {
    return true
  }
}
