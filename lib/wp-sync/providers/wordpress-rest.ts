import type { WpSyncProvider, WpPostInput, WpPostResult } from '../provider'
import { getEnv } from '../../env'
import { logger } from '../../logger'

const WP_REQUEST_TIMEOUT_MS = 10_000

function withTimeout<T>(promise: Promise<T>, ms: number): Promise<T> {
  return Promise.race([
    promise,
    new Promise<never>((_, reject) => {
      setTimeout(() => {
        reject(new Error(`WP request timeout after ${String(ms)}ms`))
      }, ms)
    }),
  ])
}

export function createWordPressRestProvider(authMode: string): WpSyncProvider {
  const env = getEnv()
  const baseUrl = env.WP_BASE_URL

  function getAuthHeaders(): Record<string, string> {
    const headers: Record<string, string> = { 'Content-Type': 'application/json' }

    if (authMode === 'application-password' && env.WP_APP_USER && env.WP_APP_PASSWORD) {
      const token = Buffer.from(`${env.WP_APP_USER}:${env.WP_APP_PASSWORD}`).toString('base64')
      headers.Authorization = `Basic ${token}`
    } else if (authMode === 'jwt' && env.WP_JWT_TOKEN) {
      headers.Authorization = `Bearer ${env.WP_JWT_TOKEN}`
    } else if (authMode === 'basic' && env.WP_BASIC_USER && env.WP_BASIC_PASSWORD) {
      const token = Buffer.from(`${env.WP_BASIC_USER}:${env.WP_BASIC_PASSWORD}`).toString('base64')
      headers.Authorization = `Basic ${token}`
    }

    return headers
  }

  async function request(
    method: string,
    path: string,
    body?: unknown,
  ): Promise<{ status: number; data: unknown }> {
    if (!baseUrl) {
      throw new Error('WP_BASE_URL is not configured')
    }

    const url = `${baseUrl.replace(/\/$/, '')}${path}`
    const headers = getAuthHeaders()

    const res = await withTimeout(
      fetch(url, {
        method,
        headers,
        body: body ? JSON.stringify(body) : undefined,
      }),
      WP_REQUEST_TIMEOUT_MS,
    )

    let data: unknown = null
    const contentType = res.headers.get('content-type') ?? ''
    if (contentType.includes('application/json')) {
      data = await res.json()
    } else {
      data = await res.text()
    }

    return { status: res.status, data }
  }

  async function create(input: WpPostInput): Promise<WpPostResult> {
    const body: Record<string, unknown> = {
      title: input.title,
      content: input.content,
      status: 'publish',
    }

    if (input.excerpt) body.excerpt = input.excerpt
    if (input.slug) body.slug = input.slug
    if (input.categories?.length) body.categories = input.categories
    if (input.tags?.length) body.tags = input.tags

    logger.info({ title: input.title, sourceType: input.sourceType }, 'WP Sync: creating post')

    const { status, data } = await request('POST', '/posts', body)

    if (status === 201) {
      const d = data as Record<string, unknown>
      return {
        wpPostId: String(d.id),
        wpUrl: typeof d.link === 'string' ? d.link : '',
        httpStatus: status,
      }
    }

    throw new Error(`WP create failed: HTTP ${String(status)} — ${JSON.stringify(data)}`)
  }

  async function update(wpPostId: string, input: WpPostInput): Promise<WpPostResult> {
    const body: Record<string, unknown> = {
      title: input.title,
      content: input.content,
    }

    if (input.excerpt) body.excerpt = input.excerpt
    if (input.slug) body.slug = input.slug
    if (input.categories?.length) body.categories = input.categories
    if (input.tags?.length) body.tags = input.tags

    logger.info({ wpPostId, title: input.title }, 'WP Sync: updating post')

    const { status, data } = await request('PUT', `/posts/${wpPostId}`, body)

    if (status === 200 || status === 201) {
      const d = data as Record<string, unknown>
      return {
        wpPostId: String(d.id),
        wpUrl: typeof d.link === 'string' ? d.link : '',
        httpStatus: status,
      }
    }

    if (status === 404) {
      logger.info({ wpPostId, title: input.title }, 'WP Sync: post not found on update, recreating')
      return create(input)
    }

    throw new Error(`WP update failed: HTTP ${String(status)} — ${JSON.stringify(data)}`)
  }

  async function doDelete(wpPostId: string): Promise<void> {
    logger.info({ wpPostId }, 'WP Sync: deleting post')

    const { status, data } = await request('DELETE', `/posts/${wpPostId}?force=true`)

    if (status !== 200 && status !== 204) {
      throw new Error(`WP delete failed: HTTP ${String(status)} — ${JSON.stringify(data)}`)
    }
  }

  async function healthCheck() {
    if (!baseUrl) {
      return { ok: false, latencyMs: 0 }
    }

    const start = Date.now()
    try {
      const res = await withTimeout(
        fetch(baseUrl.replace(/\/$/, ''), { method: 'GET' }),
        WP_REQUEST_TIMEOUT_MS,
      )
      const latencyMs = Date.now() - start
      return { ok: res.ok, latencyMs }
    } catch {
      return { ok: false, latencyMs: Date.now() - start }
    }
  }

  return { create, update, delete: doDelete, healthCheck }
}
