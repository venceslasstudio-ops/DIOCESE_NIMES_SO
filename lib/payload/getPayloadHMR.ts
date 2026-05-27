import { getPayload as gp } from 'payload'
import config from '@/payload.config'
import type { Payload } from 'payload'

// Stub Payload utilisé UNIQUEMENT pendant `next build` (Workers Builds)
// quand DATABASE_URL n'est pas exposé au build env (vit seulement dans le
// runtime worker env). Les `generateStaticParams` / `generateMetadata` qui
// touchent la DB reçoivent un résultat vide → Next pré-rend zéro page
// pour les routes dynamiques. Le rendu réel se fait au runtime avec la
// vraie DB. Cohérent avec le pattern force-dynamic documenté dans CLAUDE.md.
function createBuildStub(): Payload {
  const emptyPaginated = {
    docs: [] as unknown[],
    totalDocs: 0,
    totalPages: 0,
    page: 1,
    pagingCounter: 1,
    hasPrevPage: false,
    hasNextPage: false,
    prevPage: null,
    nextPage: null,
    limit: 10,
    offset: 0,
  }
  const writeError = () =>
    Promise.reject(new Error('Payload write operations désactivées pendant next build'))
  const stub = {
    find: () => Promise.resolve(emptyPaginated),
    findByID: () => Promise.resolve(null),
    findGlobal: () => Promise.resolve(null),
    findGlobalVersions: () => Promise.resolve(emptyPaginated),
    findVersions: () => Promise.resolve(emptyPaginated),
    count: () => Promise.resolve({ totalDocs: 0 }),
    create: writeError,
    update: writeError,
    updateGlobal: writeError,
    delete: writeError,
    auth: () => Promise.resolve({ user: null, permissions: {}, responseHeaders: new Headers() }),
  }
  return stub as unknown as Payload
}

export const getPayload = async (): Promise<Payload> => {
  const dbUrl = process.env.DATABASE_URL
  const isBuildPhase = process.env.NEXT_PHASE === 'phase-production-build'

  if (!dbUrl || dbUrl.includes('build_placeholder')) {
    if (isBuildPhase) {
      return createBuildStub()
    }
    throw new Error('DATABASE_URL not set — Payload unavailable in this environment')
  }
  return gp({ config })
}
