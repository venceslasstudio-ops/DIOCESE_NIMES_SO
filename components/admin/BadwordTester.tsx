'use client'

import React, { useState } from 'react'

export default function BadwordTester() {
  const [testText, setTestText] = useState('')
  const [result, setResult] = useState<{ hasBadword: boolean; matches: string[] } | null>(null)

  // Dans Payload V3 on récupère les fields du form

  const handleTest = async () => {
    if (!testText.trim()) {
      setResult(null)
      return
    }

    try {
      // Puisqu'on est dans le client de l'admin, on doit appeler une API ou simuler la logique.
      // Appel API dédiée ou simulation locale simplifiée (le test précis est fait backend).
      // On va appeler une mini-route API admin test (qu'on va créer) pour utiliser la vraie logique backend.
      const res = await fetch('/api/moderation/test-badwords', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text: testText }),
      })
      // eslint-disable-next-line @typescript-eslint/no-unsafe-assignment
      const data: { hasBadword: boolean; matches: string[] } = await res.json()
      setResult(data)
    } catch (err) {
      console.error('Erreur test badwords', err)
      setResult({ hasBadword: false, matches: [] }) // fallback
    }
  }

  return (
    <div
      style={{
        padding: '20px',
        border: '1px solid #E2E8F0',
        borderRadius: '4px',
        marginBottom: '40px',
        backgroundColor: '#F8FAFC',
      }}
    >
      <h3 style={{ margin: '0 0 10px 0', fontSize: '16px' }}>Testeur de filtre en direct</h3>
      <p style={{ margin: '0 0 15px 0', color: '#64748B', fontSize: '14px' }}>
        Testez une phrase pour voir si elle serait bloquée par la liste actuelle. N&apos;oubliez pas
        d&apos;enregistrer vos mots avant de tester, car le testeur utilise la version sauvegardée
        en base.
      </p>

      <div style={{ display: 'flex', gap: '10px', marginBottom: '15px' }}>
        <input
          type="text"
          value={testText}
          onChange={(e) => {
            setTestText(e.target.value)
          }}
          placeholder="Entrez un texte à tester..."
          style={{ flex: 1, padding: '10px', border: '1px solid #CBD5E1', borderRadius: '4px' }}
          onKeyDown={(e) => {
            if (e.key === 'Enter') void handleTest()
          }}
        />
        <button
          onClick={() => {
            void handleTest()
          }}
          style={{
            padding: '10px 20px',
            backgroundColor: '#0F172A',
            color: 'white',
            border: 'none',
            borderRadius: '4px',
            cursor: 'pointer',
          }}
        >
          Tester
        </button>
      </div>

      {result ? (
        <div
          style={{
            padding: '12px',
            backgroundColor: result.hasBadword ? '#FEF2F2' : '#F0FDF4',
            border: `1px solid ${result.hasBadword ? '#FCA5A5' : '#86EFAC'}`,
            borderRadius: '4px',
          }}
        >
          {result.hasBadword ? (
            <div>
              <p style={{ margin: '0 0 5px 0', color: '#991B1B', fontWeight: 'bold' }}>
                ⚠️ Texte flaggé
              </p>
              <p style={{ margin: 0, color: '#7F1D1D', fontSize: '14px' }}>
                Mots détectés : <strong>{result.matches.join(', ')}</strong>
              </p>
            </div>
          ) : (
            <p style={{ margin: 0, color: '#166534', fontWeight: 'bold' }}>✅ Texte autorisé</p>
          )}
        </div>
      ) : null}
    </div>
  )
}
