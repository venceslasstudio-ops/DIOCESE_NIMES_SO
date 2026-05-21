'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'

const ROLES = [
  { role: 'super-admin', label: 'Super Admin', color: '#dc2626' },
  { role: 'pretre', label: 'Prêtre', color: '#7c3aed' },
  { role: 'contributeur', label: 'Contributeur', color: '#2563eb' },
  { role: 'moderateur', label: 'Modérateur', color: '#0891b2' },
  { role: 'utilisateur-verifie', label: 'Utilisateur vérifié', color: '#059669' },
  { role: 'utilisateur', label: 'Utilisateur', color: '#6b7280' },
] as const

export default function DevLoginPage() {
  const router = useRouter()
  const [loading, setLoading] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  async function loginAs(role: string) {
    setLoading(role)
    setError(null)
    try {
      const res = await fetch('/api/dev/login-as-role', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ role }),
      })
      // Parser le body de façon défensive (peut être vide ou HTML)
      let data: { ok?: boolean; error?: string } = {}
      try {
        data = await res.json()
      } catch {
        data = { error: `HTTP ${res.status} — body vide ou non-JSON` }
      }
      if (!res.ok || !data.ok) {
        setError(data.error ?? `Erreur ${res.status}`)
        return
      }
      // Full reload obligatoire : `/dev/*` et `/` sont dans des route groups
      // différents, chacun avec son propre `<html>`/`<body>`. Une nav client
      // (router.push) est silencieusement bloquée par Next.js dans ce cas.
      // window.location force un GET complet vers `/admin` (cible naturelle
      // d'un login admin), avec les cookies Supabase fraîchement posés.
      const target = role === 'utilisateur' || role === 'utilisateur-verifie' ? '/' : '/admin'
      window.location.href = target
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Erreur réseau')
    } finally {
      setLoading(null)
    }
  }

  return (
    <div
      style={{
        minHeight: '100dvh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        background: '#0f172a',
        fontFamily: 'system-ui, sans-serif',
      }}
    >
      <div
        style={{
          background: '#1e293b',
          border: '1px solid #334155',
          borderRadius: 16,
          padding: '2rem',
          width: '100%',
          maxWidth: 420,
        }}
      >
        <div style={{ marginBottom: '1.5rem', textAlign: 'center' }}>
          <div style={{ fontSize: 32, marginBottom: 8 }}>🔧</div>
          <h1 style={{ color: '#f1f5f9', fontSize: 20, fontWeight: 700, margin: 0 }}>Dev Login</h1>
          <p style={{ color: '#94a3b8', fontSize: 13, marginTop: 6 }}>
            Connexion rapide — dev uniquement
          </p>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          {ROLES.map(({ role, label, color }) => (
            <button
              key={role}
              onClick={() => void loginAs(role)}
              disabled={loading !== null}
              style={{
                background: loading === role ? color + '33' : color + '22',
                border: `1px solid ${color}55`,
                borderRadius: 10,
                padding: '0.75rem 1rem',
                cursor: loading !== null ? 'not-allowed' : 'pointer',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                transition: 'background 0.15s',
                opacity: loading !== null && loading !== role ? 0.5 : 1,
              }}
            >
              <span style={{ color: '#f1f5f9', fontWeight: 600, fontSize: 14 }}>{label}</span>
              <span style={{ color: '#94a3b8', fontSize: 11, fontFamily: 'monospace' }}>
                {loading === role ? '...' : `e2e+${role}@nimes-sud.catholique.fr`}
              </span>
            </button>
          ))}
        </div>

        {error ? (
          <div
            style={{
              marginTop: '1rem',
              background: '#dc262622',
              border: '1px solid #dc262655',
              borderRadius: 8,
              padding: '0.5rem 0.75rem',
              color: '#fca5a5',
              fontSize: 13,
            }}
          >
            {error}
          </div>
        ) : null}

        <p style={{ color: '#475569', fontSize: 11, marginTop: '1.5rem', textAlign: 'center' }}>
          Cette page n&apos;est pas accessible en production.
        </p>
      </div>
    </div>
  )
}
