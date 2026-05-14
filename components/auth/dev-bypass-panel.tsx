'use client'

import { useState } from 'react'

const ROLES = [
  { role: 'super-admin', label: 'Super Admin' },
  { role: 'pretre', label: 'Prêtre' },
  { role: 'contributeur', label: 'Contributeur' },
  { role: 'utilisateur-verifie', label: 'Utilisateur vérifié' },
  { role: 'utilisateur', label: 'Visiteur' },
] as const

export function DevBypassPanel({ next }: { next: string }) {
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
      let data: { ok?: boolean; error?: string } = {}
      try {
        data = await res.json()
      } catch {
        data = { error: `HTTP ${res.status}` }
      }
      if (!res.ok || !data.ok) {
        setError(data.error ?? `Erreur ${res.status}`)
        return
      }
      // Hard redirect : force le middleware à relire les cookies Supabase fraîchement posés
      window.location.href = next
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Erreur réseau')
    } finally {
      setLoading(null)
    }
  }

  return (
    <div className="mt-6 rounded-xl border border-dashed border-amber-400/40 bg-amber-50/60 p-4 dark:bg-amber-950/20">
      <p className="mb-3 text-center text-[11px] font-semibold tracking-widest text-amber-700/70 uppercase dark:text-amber-400/70">
        Dev · Connexion rapide
      </p>
      <div className="flex flex-wrap justify-center gap-2">
        {ROLES.map(({ role, label }) => (
          <button
            key={role}
            type="button"
            disabled={loading !== null}
            onClick={() => void loginAs(role)}
            className="rounded-lg border border-amber-300/60 bg-white px-3 py-1.5 text-xs font-medium text-amber-800 transition hover:bg-amber-100 disabled:opacity-50 dark:border-amber-700/40 dark:bg-amber-900/20 dark:text-amber-300 dark:hover:bg-amber-800/30"
          >
            {loading === role ? '…' : label}
          </button>
        ))}
      </div>
      {error ? <p className="mt-2 text-center text-[11px] text-red-500">{error}</p> : null}
    </div>
  )
}
