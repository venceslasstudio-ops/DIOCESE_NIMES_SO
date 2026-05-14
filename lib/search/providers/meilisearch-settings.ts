import type { IndexOptions, Settings } from 'meilisearch'
import type { SearchIndexName } from '../provider'

const STOP_WORDS = [
  'le',
  'la',
  'les',
  'de',
  'du',
  'des',
  'et',
  'à',
  'a',
  'pour',
  'sur',
  'en',
  'dans',
]

const SYNONYMS: Record<string, string[]> = {
  messe: ['eucharistie'],
  cure: ['pretre', 'prêtre'],
  eglise: ['église', 'eglise', 'paroisse'],
  obseques: [
    'obsèques',
    'funérailles',
    'enterrement',
    'deuil',
    'veille obseques',
    'veille obsèques',
  ],
  deuil: ['obsèques', 'funérailles', 'enterrement', 'perte', 'deuil'],
}

const BASE_RANKING: Settings['rankingRules'] = [
  'words',
  'typo',
  'proximity',
  'attribute',
  'sort',
  'exactness',
]

function baseSettings(): Partial<Settings> {
  return {
    stopWords: STOP_WORDS,
    synonyms: SYNONYMS,
    typoTolerance: {
      enabled: true,
      minWordSizeForTypos: { oneTypo: 4, twoTypos: 8 },
    },
  }
}

export const MEILISEARCH_INDEX_SETTINGS: Record<
  SearchIndexName,
  { options?: IndexOptions; settings: Settings }
> = {
  annonces: {
    settings: {
      ...baseSettings(),
      searchableAttributes: ['title', 'body', 'tags'],
      filterableAttributes: ['paroisseSlug', 'categorie', 'tags', 'publishedAt'],
      sortableAttributes: ['publishedAt'],
      rankingRules: [...BASE_RANKING, 'publishedAt:desc'],
    },
  },
  homelies: {
    settings: {
      ...baseSettings(),
      searchableAttributes: ['title', 'body'],
      filterableAttributes: ['paroisseSlug', 'categorie', 'publishedAt'],
      sortableAttributes: ['publishedAt'],
      rankingRules: [...BASE_RANKING, 'publishedAt:desc'],
    },
  },
  evenements: {
    settings: {
      ...baseSettings(),
      searchableAttributes: ['title', 'body', 'tags'],
      filterableAttributes: ['paroisseSlug', 'categorie', 'tags', 'publishedAt'],
      sortableAttributes: ['publishedAt'],
      rankingRules: [...BASE_RANKING, 'publishedAt:asc'],
    },
  },
  groupes: {
    settings: {
      ...baseSettings(),
      searchableAttributes: ['title', 'body', 'paroisseSlug'],
      filterableAttributes: ['paroisseSlug', 'categorie', 'tags', 'publishedAt'],
      sortableAttributes: ['publishedAt'],
      rankingRules: [...BASE_RANKING, 'publishedAt:desc'],
    },
  },
}
