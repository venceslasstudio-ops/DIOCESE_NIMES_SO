'use client'

import React, { useState, useEffect } from 'react'

export default function FlaggedCommentsLink() {
  const [count, setCount] = useState<number | null>(null)

  useEffect(() => {
    fetch('/api/moderation/flagged-comments')
      .then((res): Promise<{ success: boolean; data: unknown[] }> => {
        if (!res.ok) throw new Error('API error')
        return res.json()
      })
      .then((data) => {
        if (data.success) {
          setCount(data.data.length)
        }
      })
      .catch((err: unknown) => {
        console.error('Could not fetch flagged comments count', err)
      })
  }, [])

  if (count === null || count === 0) return null

  return (
    <div
      style={{
        marginBottom: '24px',
        padding: '16px',
        backgroundColor: '#FEF2F2',
        borderRadius: '4px',
        border: '1px solid #FCA5A5',
      }}
    >
      <h3 style={{ margin: '0 0 8px 0', color: '#991B1B', fontSize: '18px' }}>
        ⚠️ Modération requise
      </h3>
      <p style={{ margin: '0 0 16px 0', color: '#7F1D1D' }}>
        Il y a{' '}
        <strong>
          {count} commentaire{count > 1 ? 's' : ''}
        </strong>{' '}
        flaggé{count > 1 ? 's' : ''} automatiquement par le filtre de mots interdits.
      </p>
      {/* Dans un vrai setup admin on ferait un view dédié, ici on pointe vers l'API ou on ajoute des instructions */}
      <p style={{ margin: 0, fontSize: '14px', color: '#991B1B' }}>
        Consultez l&apos;API{' '}
        <a
          href="/api/moderation/flagged-comments"
          target="_blank"
          style={{ textDecoration: 'underline' }}
        >
          /api/moderation/flagged-comments
        </a>{' '}
        pour les voir, ou gérez-les directement dans Supabase pour l&apos;instant.
      </p>
    </div>
  )
}
