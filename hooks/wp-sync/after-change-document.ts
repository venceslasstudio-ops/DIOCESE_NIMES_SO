/* eslint-disable @typescript-eslint/no-unsafe-return */
import type { CollectionAfterChangeHook, CollectionAfterDeleteHook } from 'payload'
import { syncDocumentToWp } from '../../lib/wp-sync/sync-document'

function safeId(value: unknown): string {
  if (typeof value === 'string') return value
  if (typeof value === 'number') return String(value)
  return ''
}

export const wpSyncAfterChange: CollectionAfterChangeHook = ({
  doc,
  operation,
  collection,
  req,
}) => {
  const docData = doc as Record<string, unknown>
  const docStatus = docData.statut as string | undefined
  const docId = safeId(docData.id)

  if (!docId) return doc

  if (docStatus === 'published') {
    setImmediate(() => {
      syncDocumentToWp({
        collection: collection.slug as 'annonces' | 'evenements' | 'homelies',
        docId,
        action: operation === 'create' ? 'create' : 'update',
        payload: req.payload,
        reason: 'hook-after-change',
      }).catch(() => {
        /* ignored */
      })
    })
  }

  return doc
}

export const wpSyncAfterDelete: CollectionAfterDeleteHook = ({ doc, collection, req }) => {
  const docData = doc as Record<string, unknown>
  const docId = safeId(docData.id)

  if (!docId) return doc

  setImmediate(() => {
    syncDocumentToWp({
      collection: collection.slug as 'annonces' | 'evenements' | 'homelies',
      docId,
      action: 'delete',
      payload: req.payload,
      reason: 'hook-after-change',
    }).catch(() => {
      /* ignored */
    })
  })

  return doc
}
