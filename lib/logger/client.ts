const MAX_STACK_LEN = 5000

export interface ClientErrorPayload {
  message: string
  stack?: string
  boundary?: string
  route?: string
  requestId?: string
  extra?: Record<string, unknown>
}

function getPageRequestId(): string | undefined {
  if (typeof document === 'undefined') return undefined
  return document.querySelector('meta[name="x-request-id"]')?.getAttribute('content') ?? undefined
}

export function logClientError(
  error: unknown,
  ctx?: { boundary?: string; extra?: Record<string, unknown> },
): void {
  const err = error instanceof Error ? error : new Error(String(error))
  const stack = err.stack ? err.stack.slice(0, MAX_STACK_LEN) : undefined
  const payload: ClientErrorPayload = {
    message: err.message,
    stack,
    boundary: ctx?.boundary,
    route: typeof window !== 'undefined' ? window.location.pathname : undefined,
    requestId: getPageRequestId(),
    extra: ctx?.extra,
  }

  fetch('/api/logs/client-error', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
    keepalive: true,
  }).catch(() => {
    // Silence — logging failure must never crash the app
  })
}
