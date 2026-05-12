'use client'

import { useCallback, useState } from 'react'
import { Copy, ExternalLink, RefreshCw, Trash2, Plus } from 'lucide-react'
import { Switch } from '@/components/ui/switch'
import { Label } from '@/components/ui/label'
import type { Paroisse, CalendarToken } from '@/payload-types'
import type { CalendarSources, ParoisseSlug } from '@/lib/calendar/sources-schema'

interface PersoSectionProps {
  initialTokens: CalendarToken[]
  paroisses: Paroisse[]
  userParoisseSlug?: string
}

function maskToken(token: string): string {
  return token.length > 4 ? `${token.slice(0, 4)}...` : '****'
}

interface TokenCardProps {
  token: CalendarToken
  paroisses: Paroisse[]
  onUpdate: (id: number, sources: CalendarSources) => Promise<void>
  onRotate: (id: number) => Promise<void>
  onDelete: (id: number) => Promise<void>
}

function TokenCard({ token, paroisses, onUpdate, onRotate, onDelete }: TokenCardProps) {
  const [sources, setSources] = useState<CalendarSources>(
    (token.sources as CalendarSources | undefined) ?? {
      version: 1,
      paroisses: [],
      types: [],
      liturgique: false,
      inscriptions: false,
    },
  )
  const [saving, setSaving] = useState(false)
  const [copied, setCopied] = useState(false)
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false)

  const url = `${typeof window !== 'undefined' ? window.location.origin : ''}/api/calendar/perso/${token.token}.ics`
  const webcalUrl = url.replace(/^https?:\/\//, 'webcal://')

  const toggleParoisse = (slug: ParoisseSlug) => {
    const next = sources.paroisses.includes(slug)
      ? sources.paroisses.filter((s) => s !== slug)
      : [...sources.paroisses, slug]
    const nextSources = { ...sources, paroisses: next }
    setSources(nextSources)
    void save(nextSources)
  }

  const toggleType = (type: CalendarSources['types'][number]) => {
    const next = sources.types.includes(type)
      ? sources.types.filter((t) => t !== type)
      : [...sources.types, type]
    const nextSources = { ...sources, types: next }
    setSources(nextSources)
    void save(nextSources)
  }

  const save = async (nextSources: CalendarSources) => {
    setSaving(true)
    try {
      await onUpdate(token.id, nextSources)
    } finally {
      setSaving(false)
    }
  }

  const handleCopy = useCallback(async () => {
    try {
      await navigator.clipboard.writeText(url)
      setCopied(true)
      setTimeout(() => {
        setCopied(false)
      }, 2000)
    } catch {
      // ignore
    }
  }, [url])

  return (
    <div className="rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] p-4">
      <div className="mb-3 flex items-center justify-between">
        <div>
          <h3 className="font-medium text-[var(--color-text-primary)]">
            {token.label ?? 'Mon calendrier'}
          </h3>
          <p className="text-xs text-[var(--color-text-primary)]/60">
            Token : {maskToken(token.token)}
            {saving ? <span className="ml-2">Sauvegarde…</span> : null}
          </p>
        </div>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => {
              void handleCopy()
            }}
            aria-label="Copier l'URL du calendrier personnel"
            className="inline-flex items-center gap-1 rounded-lg bg-[var(--color-surface-hover)] px-3 py-1.5 text-xs font-medium text-[var(--color-text-primary)] transition-colors hover:bg-[var(--color-border)]"
          >
            <Copy size={14} aria-hidden="true" />
            {copied ? 'Copié !' : 'Copier'}
          </button>
          <a
            href={webcalUrl}
            className="inline-flex items-center gap-1 rounded-lg bg-[var(--color-primary)] px-3 py-1.5 text-xs font-medium text-[var(--color-background)] transition-opacity hover:opacity-90"
          >
            <ExternalLink size={14} aria-hidden="true" />
            Ouvrir
          </a>
        </div>
      </div>

      <div className="mb-4">
        <input
          readOnly
          value={url}
          onFocus={(e) => {
            e.target.select()
          }}
          aria-label="URL du calendrier personnel"
          className="w-full rounded-lg bg-[var(--color-surface-hover)] px-3 py-2 text-xs text-[var(--color-text-primary)]/80 outline-none"
        />
      </div>

      <div className="mb-4 space-y-3">
        <div>
          <p className="mb-2 text-xs font-medium text-[var(--color-text-primary)]/70">Paroisses</p>
          <div className="flex flex-wrap gap-3">
            {paroisses.map((p) => (
              <div key={p.slug} className="flex items-center gap-2">
                <Switch
                  id={`paroisse-${String(token.id)}-${p.slug}`}
                  checked={sources.paroisses.includes(p.slug as ParoisseSlug)}
                  onCheckedChange={() => {
                    toggleParoisse(p.slug as ParoisseSlug)
                  }}
                />
                <Label
                  htmlFor={`paroisse-${String(token.id)}-${p.slug}`}
                  className="text-sm text-[var(--color-text-primary)]"
                >
                  {p.nomCourt ?? p.nom}
                </Label>
              </div>
            ))}
          </div>
        </div>

        <div>
          <p className="mb-2 text-xs font-medium text-[var(--color-text-primary)]/70">Types</p>
          <div className="flex flex-wrap gap-3">
            {(
              [
                ['messes', 'Messes'],
                ['evenements', 'Événements'],
                ['vieParoisse', 'Vie paroissiale'],
              ] as const
            ).map(([key, label]) => (
              <div key={key} className="flex items-center gap-2">
                <Switch
                  id={`type-${String(token.id)}-${key}`}
                  checked={sources.types.includes(key)}
                  onCheckedChange={() => {
                    toggleType(key)
                  }}
                />
                <Label
                  htmlFor={`type-${String(token.id)}-${key}`}
                  className="text-sm text-[var(--color-text-primary)]"
                >
                  {label}
                </Label>
              </div>
            ))}
          </div>
        </div>

        <div className="flex flex-wrap gap-3">
          <div className="flex items-center gap-2">
            <Switch
              id={`liturgique-${String(token.id)}`}
              checked={sources.liturgique}
              onCheckedChange={(checked) => {
                const next = { ...sources, liturgique: checked }
                setSources(next)
                void save(next)
              }}
            />
            <Label
              htmlFor={`liturgique-${String(token.id)}`}
              className="text-sm text-[var(--color-text-primary)]"
            >
              Calendrier liturgique
            </Label>
          </div>
          <div className="flex items-center gap-2">
            <Switch
              id={`inscriptions-${String(token.id)}`}
              checked={sources.inscriptions}
              onCheckedChange={(checked) => {
                const next = { ...sources, inscriptions: checked }
                setSources(next)
                void save(next)
              }}
            />
            <Label
              htmlFor={`inscriptions-${String(token.id)}`}
              className="text-sm text-[var(--color-text-primary)]"
            >
              Mes inscriptions
            </Label>
          </div>
        </div>
      </div>

      {copied ? (
        <span aria-live="polite" className="sr-only">
          URL copiée
        </span>
      ) : null}

      <div className="flex gap-2 border-t border-[var(--color-border)] pt-3">
        <button
          type="button"
          onClick={() => {
            void onRotate(token.id)
          }}
          className="inline-flex items-center gap-1 rounded-lg bg-[var(--color-surface-hover)] px-3 py-1.5 text-xs font-medium text-[var(--color-text-primary)] transition-colors hover:bg-[var(--color-border)]"
        >
          <RefreshCw size={14} aria-hidden="true" />
          Renouveler le lien
        </button>
        {!showDeleteConfirm ? (
          <button
            type="button"
            onClick={() => {
              setShowDeleteConfirm(true)
            }}
            className="inline-flex items-center gap-1 rounded-lg bg-red-100 px-3 py-1.5 text-xs font-medium text-red-700 transition-colors hover:bg-red-200 dark:bg-red-900/30 dark:text-red-300 dark:hover:bg-red-900/50"
          >
            <Trash2 size={14} aria-hidden="true" />
            Supprimer
          </button>
        ) : (
          <div className="flex items-center gap-2">
            <span className="text-xs text-red-600 dark:text-red-400">Confirmer ?</span>
            <button
              type="button"
              onClick={() => {
                void onDelete(token.id)
              }}
              className="rounded-lg bg-red-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-red-700"
            >
              Oui
            </button>
            <button
              type="button"
              onClick={() => {
                setShowDeleteConfirm(false)
              }}
              className="rounded-lg bg-[var(--color-surface-hover)] px-3 py-1.5 text-xs font-medium text-[var(--color-text-primary)] hover:bg-[var(--color-border)]"
            >
              Non
            </button>
          </div>
        )}
      </div>
    </div>
  )
}

export function PersoSection({ initialTokens, paroisses, userParoisseSlug }: PersoSectionProps) {
  const [tokens, setTokens] = useState<CalendarToken[]>(initialTokens)
  const [creating, setCreating] = useState(false)

  const handleCreate = async () => {
    setCreating(true)
    try {
      const res = await fetch('/api/calendar-tokens', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          label: 'Mon calendrier personnalisé',
          sources: {
            version: 1,
            paroisses: userParoisseSlug ? [userParoisseSlug] : [],
            types: ['messes', 'evenements', 'vieParoisse'],
            liturgique: false,
            inscriptions: true,
          },
        }),
      })
      if (!res.ok) throw new Error('create_failed')
      const data = (await res.json()) as CalendarToken
      setTokens((prev) => [data, ...prev])
    } finally {
      setCreating(false)
    }
  }

  const handleUpdate = async (id: number, sources: CalendarSources) => {
    const res = await fetch(`/api/calendar-tokens/${String(id)}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ sources }),
    })
    if (!res.ok) throw new Error('update_failed')
  }

  const handleRotate = async (id: number) => {
    const res = await fetch(`/api/calendar-tokens/${String(id)}/rotate`, { method: 'POST' })
    if (!res.ok) throw new Error('rotate_failed')
    const data = (await res.json()) as { id: number; token: string; url: string }
    setTokens((prev) =>
      prev.map((t) => (t.id === id ? { ...t, id: data.id, token: data.token } : t)),
    )
  }

  const handleDelete = async (id: number) => {
    const res = await fetch(`/api/calendar-tokens/${String(id)}`, { method: 'DELETE' })
    if (!res.ok) throw new Error('delete_failed')
    setTokens((prev) => prev.filter((t) => t.id !== id))
  }

  if (tokens.length === 0) {
    return (
      <div className="rounded-xl border border-dashed border-[var(--color-border)] bg-[var(--color-surface)] p-6 text-center">
        <p className="mb-4 text-sm text-[var(--color-text-primary)]/70">
          Crée un calendrier personnalisé pour synchroniser tes événements paroissiaux dans ton
          agenda externe.
        </p>
        <button
          type="button"
          onClick={() => void handleCreate()}
          disabled={creating}
          className="inline-flex items-center gap-2 rounded-lg bg-[var(--color-primary)] px-4 py-2 text-sm font-medium text-[var(--color-background)] transition-opacity hover:opacity-90 disabled:opacity-50"
        >
          <Plus size={16} aria-hidden="true" />
          {creating ? 'Création…' : 'Créer mon calendrier personnalisé'}
        </button>
      </div>
    )
  }

  return (
    <div className="space-y-4">
      {tokens.map((token) => (
        <TokenCard
          key={token.id}
          token={token}
          paroisses={paroisses}
          onUpdate={handleUpdate}
          onRotate={handleRotate}
          onDelete={handleDelete}
        />
      ))}
      {tokens.length < 3 ? (
        <button
          type="button"
          onClick={() => void handleCreate()}
          disabled={creating}
          className="inline-flex items-center gap-2 rounded-lg border border-dashed border-[var(--color-border)] px-4 py-2 text-sm font-medium text-[var(--color-text-primary)]/70 transition-colors hover:bg-[var(--color-surface-hover)] disabled:opacity-50"
        >
          <Plus size={16} aria-hidden="true" />
          {creating ? 'Création…' : 'Ajouter un autre calendrier'}
        </button>
      ) : null}
    </div>
  )
}
