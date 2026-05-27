/**
 * Stub no-op pour @sentry/* utilisé quand SENTRY_ENABLED=false.
 * Évite de bundler le SDK Sentry complet (≈ 20 MiB uncompressed) tout en
 * gardant les imports `import * as Sentry from '@sentry/nextjs'` valides.
 *
 * Activé via webpack alias dans next.config.ts.
 */

const noop = (): undefined => undefined
const passthrough = <T>(fn: T): T => fn
const asyncPassthrough = async <T>(fn: () => Promise<T>): Promise<T> => fn()

// Span stub: ignore the callback wrapper and just exec the function.
function startSpanStub<T>(_opts: unknown, fn: (span: unknown) => T): T {
  return fn({ setAttribute: noop, setStatus: noop, end: noop })
}

const captureExceptionStub = (_err: unknown, _opts?: unknown): string => 'stub-event-id'

const sentryStub = {
  init: noop,
  captureException: captureExceptionStub,
  captureMessage: (_msg: string, _opts?: unknown) => 'stub-event-id',
  captureEvent: noop,
  setTag: noop,
  setTags: noop,
  setUser: noop,
  setContext: noop,
  setExtra: noop,
  setExtras: noop,
  addBreadcrumb: noop,
  withScope: passthrough,
  configureScope: noop,
  startSpan: startSpanStub,
  startSpanManual: startSpanStub,
  startNewTrace: passthrough,
  startInactiveSpan: () => ({ setAttribute: noop, setStatus: noop, end: noop }),
  getActiveSpan: () => null,
  getCurrentScope: () => ({ setTag: noop, setUser: noop, setContext: noop, setExtra: noop }),
  getIsolationScope: () => ({ setTag: noop, setUser: noop, setContext: noop, setExtra: noop }),
  withIsolationScope: passthrough,
  withActiveSpan: passthrough,
  flush: () => Promise.resolve(true),
  close: () => Promise.resolve(true),
  // Next.js specific exports
  captureRouterTransitionStart: noop,
  captureUnderscoreErrorException: noop,
  wrapApiHandlerWithSentry: passthrough,
  wrapGetServerSidePropsWithSentry: passthrough,
  wrapGetStaticPropsWithSentry: passthrough,
  withSentry: passthrough,
  withSentryConfig: passthrough,
  // Browser specific
  browserTracingIntegration: () => ({ name: 'BrowserTracing' }),
  browserProfilingIntegration: () => ({ name: 'BrowserProfiling' }),
  replayIntegration: () => ({ name: 'Replay' }),
  feedbackIntegration: () => ({ name: 'Feedback' }),
  // Server specific
  httpIntegration: () => ({ name: 'Http' }),
  nodeContextIntegration: () => ({ name: 'NodeContext' }),
  // Misc utility
  isInitialized: () => false,
  getClient: () => null,
  getDefaultIntegrations: () => [],
  defaultStackParser: { parse: () => [] },
  makeFetchTransport: () => ({}),
  // Async helpers
  asyncPassthrough,
}

export default sentryStub
export const init = noop
export const captureException = captureExceptionStub
export const captureMessage = sentryStub.captureMessage
export const startSpan = sentryStub.startSpan
export const startSpanManual = sentryStub.startSpanManual
export const startInactiveSpan = sentryStub.startInactiveSpan
export const setTag = noop
export const setUser = noop
export const setContext = noop
export const addBreadcrumb = noop
export const withScope = passthrough
export const flush = sentryStub.flush
export const close = sentryStub.close
export const captureRouterTransitionStart = noop
export const wrapApiHandlerWithSentry = passthrough
export const withSentryConfig = passthrough
