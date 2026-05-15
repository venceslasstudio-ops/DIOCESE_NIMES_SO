'use client'

import React, { useState } from 'react'
import { useDocumentInfo } from '@payloadcms/ui'

export function WpSyncSidebarField() {
  const { id, docConfig } = useDocumentInfo()
  const collectionSlug = docConfig?.slug ?? ''
  const docId = typeof id === 'string' ? id : String(id ?? '')

  const [loading, setLoading] = useState<string | null>(null)
  const [message, setMessage] = useState<string | null>(null)

  async function handleResync() {
    if (!docId || !collectionSlug) return
    setLoading('resync')
    setMessage(null)
    try {
      const res = await fetch('/api/wp-sync/resync', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ docId, collection: collectionSlug }),
      })
      const data: { status?: string; error?: string } = await res.json()
      if (res.ok && data.status === 'success') {
        setMessage('Resynchronisé avec succès')
        window.location.reload()
      } else {
        setMessage(`Échec : ${data.error ?? 'inconnu'}`)
      }
    } catch {
      setMessage('Erreur réseau')
    } finally {
      setLoading(null)
    }
  }

  async function handleDisable() {
    if (!docId || !collectionSlug) return
    if (!window.confirm('Désactiver la synchronisation WordPress pour ce document ?')) return
    setLoading('disable')
    setMessage(null)
    try {
      const res = await fetch('/api/wp-sync/disable', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ docId, collection: collectionSlug }),
      })
      if (res.ok) {
        setMessage('Sync désactivée')
        window.location.reload()
      } else {
        const data: { error?: string } = await res.json()
        setMessage(`Échec : ${data.error ?? 'inconnu'}`)
      }
    } catch {
      setMessage('Erreur réseau')
    } finally {
      setLoading(null)
    }
  }

  return (
    <div className="field-type">
      <div className="field-label" style={{ marginBottom: '8px' }}>
        Actions WordPress
      </div>
      <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
        <button
          type="button"
          onClick={() => {
            void handleResync()
          }}
          disabled={!!loading}
          className="btn btn--size-small btn--style-primary"
          style={{ width: '100%' }}
        >
          {loading === 'resync' ? '⏳ Sync en cours…' : 'Resynchroniser'}
        </button>
        <button
          type="button"
          onClick={() => {
            void handleDisable()
          }}
          disabled={!!loading}
          className="btn btn--size-small btn--style-secondary"
          style={{ width: '100%' }}
        >
          {loading === 'disable' ? '⏳ Désactivation…' : 'Désactiver la sync'}
        </button>
        {message ? (
          <p
            style={{
              marginTop: '4px',
              fontSize: '12px',
              color:
                message.includes('succès') || message.includes('désactivée')
                  ? '#065f46'
                  : '#991b1b',
            }}
          >
            {message}
          </p>
        ) : null}
      </div>
    </div>
  )
}

export default WpSyncSidebarField
