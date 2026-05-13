'use client'

import React, { useState } from 'react'

export function WpSyncResyncButton({ docId, collection }: { docId: string; collection: string }) {
  const [loading, setLoading] = useState(false)
  const [result, setResult] = useState<string | null>(null)

  async function handleResync() {
    setLoading(true)
    setResult(null)
    try {
      const res = await fetch('/api/wp-sync/resync', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ docId, collection }),
      })
      const data = (await res.json()) as { status?: string; error?: string }
      setResult(
        data.status === 'success'
          ? 'Resynchronisé avec succès'
          : `Échec: ${data.error ?? 'inconnu'}`,
      )
    } catch {
      setResult('Erreur réseau')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div style={{ marginTop: '8px' }}>
      <button
        onClick={() => {
          void handleResync()
        }}
        disabled={loading}
        style={{
          padding: '6px 12px',
          fontSize: '13px',
          borderRadius: '6px',
          border: '1px solid #d1d5db',
          backgroundColor: loading ? '#f3f4f6' : '#fff',
          cursor: loading ? 'not-allowed' : 'pointer',
        }}
      >
        {loading ? '⏳ Sync en cours…' : '🔄 Resynchroniser'}
      </button>
      {result ? (
        <p
          style={{
            marginTop: '6px',
            fontSize: '12px',
            color: result.includes('succès') ? '#065f46' : '#991b1b',
          }}
        >
          {result}
        </p>
      ) : null}
    </div>
  )
}
