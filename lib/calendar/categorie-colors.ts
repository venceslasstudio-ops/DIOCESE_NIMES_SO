export const CATEGORIE_COLORS: Record<
  string,
  { bg: string; text: string; dark: { bg: string; text: string } }
> = {
  messe: {
    bg: 'bg-amber-100',
    text: 'text-amber-800',
    dark: { bg: 'dark:bg-amber-900/30', text: 'dark:text-amber-300' },
  },
  catechese: {
    bg: 'bg-blue-100',
    text: 'text-blue-800',
    dark: { bg: 'dark:bg-blue-900/30', text: 'dark:text-blue-300' },
  },
  reunion: {
    bg: 'bg-gray-100',
    text: 'text-gray-800',
    dark: { bg: 'dark:bg-gray-700', text: 'dark:text-gray-200' },
  },
  kermesse: {
    bg: 'bg-pink-100',
    text: 'text-pink-800',
    dark: { bg: 'dark:bg-pink-900/30', text: 'dark:text-pink-300' },
  },
  pelerinage: {
    bg: 'bg-purple-100',
    text: 'text-purple-800',
    dark: { bg: 'dark:bg-purple-900/30', text: 'dark:text-purple-300' },
  },
  concert: {
    bg: 'bg-indigo-100',
    text: 'text-indigo-800',
    dark: { bg: 'dark:bg-indigo-900/30', text: 'dark:text-indigo-300' },
  },
  formation: {
    bg: 'bg-teal-100',
    text: 'text-teal-800',
    dark: { bg: 'dark:bg-teal-900/30', text: 'dark:text-teal-300' },
  },
  adoration: {
    bg: 'bg-yellow-100',
    text: 'text-yellow-800',
    dark: { bg: 'dark:bg-yellow-900/30', text: 'dark:text-yellow-300' },
  },
  autre: {
    bg: 'bg-slate-100',
    text: 'text-slate-800',
    dark: { bg: 'dark:bg-slate-700', text: 'dark:text-slate-200' },
  },
}

export const CATEGORIE_SPECIALE_COLORS: Record<string, { bg: string; text: string }> = {
  'premier-vendredi-nde': { bg: 'bg-violet-100', text: 'text-violet-800' },
  'messe-chrismale': { bg: 'bg-red-100', text: 'text-red-800' },
  'retraite-diocesaine': { bg: 'bg-green-100', text: 'text-green-800' },
  'procession-corpus-christi': { bg: 'bg-orange-100', text: 'text-orange-800' },
  'semaine-sainte': { bg: 'bg-rose-100', text: 'text-rose-800' },
}
