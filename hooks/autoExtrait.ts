import type { CollectionBeforeChangeHook } from 'payload'

import { serializeLexicalToText } from '../lib/payload/lexical'
import type { LexicalRoot } from '../lib/payload/lexical'

export const autoExtrait: CollectionBeforeChangeHook = ({ data }) => {
  const contenu = data.contenu as LexicalRoot | undefined
  if (!contenu) return data

  const extrait = serializeLexicalToText(contenu, 300)
  return { ...data, extrait }
}
