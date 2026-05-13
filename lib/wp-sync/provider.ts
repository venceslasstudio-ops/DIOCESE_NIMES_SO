export interface WpPostInput {
  title: string
  content: string
  excerpt?: string
  slug?: string
  categories?: string[]
  tags?: string[]
  featuredMediaUrl?: string
  eventDates?: { start: Date; end?: Date }
  authorName?: string
  canonicalSource: string
  sourceType: 'annonce' | 'evenement' | 'homelie'
  sourceParoisseSlug: string
}

export interface WpPostResult {
  wpPostId: string
  wpUrl: string
  httpStatus: number
}

export interface WpSyncProvider {
  create(input: WpPostInput): Promise<WpPostResult>
  update(wpPostId: string, input: WpPostInput): Promise<WpPostResult>
  delete(wpPostId: string): Promise<void>
  healthCheck(): Promise<{ ok: boolean; latencyMs: number; version?: string }>
}
