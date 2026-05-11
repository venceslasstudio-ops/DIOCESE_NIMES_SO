export const DIGEST_LIMITS = {
  annoncesNouvelles: 8,
  evenementsAVenir: 6,
  homeliesPubliees: 3,
  missionsOuvertes: 5,
  intentionsRecentes: 5,
  vieParoisse: 3,
} as const

export type DigestSectionKey = keyof typeof DIGEST_LIMITS

export interface DigestBaseItem {
  id: number | string
  title: string
  excerpt: string
  url: string
  date?: string
  imageUrl?: string
  paroisseSlug?: string
  paroisseNom?: string
}

export type AnnonceDigestItem = DigestBaseItem
export interface EvenementDigestItem extends DigestBaseItem {
  location?: string
}
export interface HomelieDigestItem extends DigestBaseItem {
  pretre?: string
}
export interface MissionDigestItem extends DigestBaseItem {
  urgency?: string
}
export interface IntentionDigestItem extends DigestBaseItem {
  authorLabel?: string
}
export interface VieParoisseDigestItem extends DigestBaseItem {
  type?: string
}

export interface DigestParishGroup<TItem extends DigestBaseItem> {
  paroisseSlug: string
  paroisseNom?: string
  paroisseCouleur?: string
  items: TItem[]
  hiddenCount?: number
}

export type DigestHiddenCounts = Record<DigestSectionKey, number>

export interface DigestSnapshot {
  weekISO: string
  weekLabel: string
  isEmpty: boolean
  totalCount: number
  hiddenCounts: DigestHiddenCounts
  sections: {
    annoncesNouvelles: DigestParishGroup<AnnonceDigestItem>[]
    evenementsAVenir: DigestParishGroup<EvenementDigestItem>[]
    homeliesPubliees: HomelieDigestItem[]
    missionsOuvertes: MissionDigestItem[]
    intentionsRecentes: IntentionDigestItem[]
    vieParoisse: VieParoisseDigestItem[]
  }
}

export interface DigestRecipient {
  id: number
  email?: string
  firstName: string
  paroissePrincipaleSlug?: string
  paroissePrincipaleNom?: string
  paroissePrincipaleCouleur?: string
  followedParoisseSlugs: string[]
  unsubscribeToken?: string
  unsubscribeUrl?: string
  preferencesUrl?: string
  legalUrl?: string
}

export interface DigestRenderOutput {
  html: string
  text: string
  subject: string
  preheader: string
}
