import type { Annonce, Evenement, Homelie } from '../../payload-types'

export type FeedType = 'tout' | 'annonces' | 'evenements' | 'homelies'

export interface AnnonceItem {
  kind: 'annonce'
  id: number
  sortDate: string
  data: Annonce
}

export interface EventItem {
  kind: 'evenement'
  id: number
  sortDate: string
  data: Evenement
}

export interface HomelyItem {
  kind: 'homelie'
  id: number
  sortDate: string
  data: Homelie
}

export type HomeFeedItem = AnnonceItem | EventItem | HomelyItem

export interface HomeFeedResult {
  docs: HomeFeedItem[]
  nextCursor: string | null
  hasMore: boolean
}
