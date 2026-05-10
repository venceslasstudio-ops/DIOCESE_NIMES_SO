// External store for the active navbar path.
//
// Why: keeping pathname state outside React lets the heavy NavbarShell parent
// (with the WebGL canvas) skip re-rendering on every navigation. Only small
// leaves (NavbarItems, NavbarActiveTracker) and the imperative animation
// loop subscribe.

type Listener = () => void

let actualPath: string | null = null
let pendingPath: string | null = null
let snapshot: string | null = null
const listeners = new Set<Listener>()

function recompute() {
  const next = pendingPath ?? actualPath
  if (next !== snapshot) {
    snapshot = next
    listeners.forEach((l) => {
      l()
    })
  }
}

export function getActivePath(): string | null {
  return snapshot
}

export function setActualPath(p: string | null): void {
  if (p === actualPath) return
  actualPath = p
  if (pendingPath !== null && pendingPath === p) pendingPath = null
  recompute()
}

export function setPendingPath(p: string | null): void {
  if (p === pendingPath) return
  pendingPath = p
  recompute()
}

export function subscribeActivePath(l: Listener): () => void {
  listeners.add(l)
  return () => {
    listeners.delete(l)
  }
}
