'use client'

import * as React from 'react'

import { Switch } from '@/components/ui/switch'
import { Label } from '@/components/ui/label'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
  DialogClose,
} from '@/components/ui/dialog'
import type { Paroisse } from '@/payload-types'
import type { NotifPrefs, NotificationType } from '@/lib/notifications/notif-prefs-schema'
import { getDefaultNotifPrefs } from '@/lib/notifications/notif-prefs-schema'

type SaveStatus = 'idle' | 'saving' | 'saved' | 'error'

const TYPE_LABELS: Record<NotificationType, string> = {
  annonces: 'Annonces',
  homelies: 'Homélies',
  evenements: 'Événements',
  missions: 'Missions',
  intentions: 'Intentions',
  commentaires: 'Commentaires',
  messages: 'Messages',
  vieParoisse: 'Vie de paroisse',
}

const CHANNEL_LABELS: Record<string, string> = {
  push: 'Push',
  email: 'Email',
  inApp: 'In-app',
}

interface NotifPrefsFormProps {
  initialPrefs: unknown
  paroisses: Paroisse[]
}

function isValidPrefs(value: unknown): value is NotifPrefs {
  return (
    typeof value === 'object' && value !== null && (value as Record<string, unknown>).version === 2
  )
}

function parseInitial(value: unknown): NotifPrefs {
  if (isValidPrefs(value)) return value
  return getDefaultNotifPrefs()
}

export function NotifPrefsForm({ initialPrefs, paroisses }: NotifPrefsFormProps) {
  const [prefs, setPrefs] = React.useState<NotifPrefs>(parseInitial(initialPrefs))
  const [saveStatus, setSaveStatus] = React.useState<SaveStatus>('idle')
  const [resetDialogOpen, setResetDialogOpen] = React.useState(false)
  const [lastError, setLastError] = React.useState<string | null>(null)

  const prevPrefsRef = React.useRef<NotifPrefs>(prefs)
  const abortRef = React.useRef<AbortController | null>(null)

  const saveTimerRef = React.useRef<ReturnType<typeof setTimeout> | null>(null)

  const persist = React.useCallback(async (nextPrefs: NotifPrefs, partial?: unknown) => {
    setSaveStatus('saving')
    setLastError(null)

    if (abortRef.current) {
      abortRef.current.abort()
    }
    abortRef.current = new AbortController()

    try {
      const res = await fetch('/api/preferences/notifications', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(partial ?? nextPrefs),
        signal: abortRef.current.signal,
      })

      if (!res.ok) {
        const data = (await res.json().catch(() => ({}))) as { error?: string }
        throw new Error(data.error ?? `Erreur ${res.status.toString()}`)
      }

      const saved = (await res.json()) as NotifPrefs
      setPrefs(saved)
      prevPrefsRef.current = saved
      setSaveStatus('saved')
      window.setTimeout(() => {
        setSaveStatus((s) => (s === 'saved' ? 'idle' : s))
      }, 2000)
    } catch (err) {
      if (err instanceof Error && err.name === 'AbortError') return
      setLastError(err instanceof Error ? err.message : 'Erreur inconnue')
      setSaveStatus('error')
      // Revert to last known good state
      setPrefs(prevPrefsRef.current)
    }
  }, [])

  const scheduleSave = React.useCallback(
    (nextPrefs: NotifPrefs, partial?: unknown) => {
      if (saveTimerRef.current) {
        clearTimeout(saveTimerRef.current)
      }
      saveTimerRef.current = setTimeout(() => {
        void persist(nextPrefs, partial)
      }, 600)
    },
    [persist],
  )

  const updateTypeChannel = (
    type: NotificationType,
    channel: 'push' | 'email' | 'inApp',
    value: boolean,
  ) => {
    const next: NotifPrefs = {
      ...prefs,
      byType: {
        ...prefs.byType,
        [type]: { ...prefs.byType[type], [channel]: value },
      },
    }
    setPrefs(next)
    prevPrefsRef.current = prefs
    scheduleSave(next, { byType: { [type]: { [channel]: value } } })
  }

  const updateParoisse = (slug: string, enabled: boolean) => {
    const next: NotifPrefs = {
      ...prefs,
      byParoisse: {
        ...prefs.byParoisse,
        [slug]: { enabled },
      },
    }
    setPrefs(next)
    prevPrefsRef.current = prefs
    scheduleSave(next, { byParoisse: { [slug]: { enabled } } })
  }

  const updateDigest = (enabled: boolean) => {
    const next: NotifPrefs = {
      ...prefs,
      digestEmail: { ...prefs.digestEmail, enabled },
    }
    setPrefs(next)
    prevPrefsRef.current = prefs
    scheduleSave(next, { digestEmail: { enabled } })
  }

  const updateQuietHours = (field: 'enabled' | 'start' | 'end', value: string | boolean) => {
    const next: NotifPrefs = {
      ...prefs,
      quietHours: { ...prefs.quietHours, [field]: value },
    }
    setPrefs(next)
    prevPrefsRef.current = prefs
    scheduleSave(next, { quietHours: { [field]: value } })
  }

  const handleReset = () => {
    const defaults = getDefaultNotifPrefs()
    setPrefs(defaults)
    setResetDialogOpen(false)
    void persist(defaults)
  }

  const types = Object.keys(TYPE_LABELS) as NotificationType[]

  return (
    <div className="space-y-8">
      {/* ── Section Par type ── */}
      <section aria-labelledby="type-heading">
        <h2
          id="type-heading"
          className="mb-4 text-xs font-semibold tracking-widest text-[var(--color-text-primary)]/50 uppercase"
        >
          Par type d’événement
        </h2>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[600px] text-sm">
            <thead>
              <tr className="border-b border-[var(--color-text-primary)]/10">
                <th className="pb-2 text-left font-medium text-[var(--color-text-primary)]/70">
                  Type
                </th>
                {(['push', 'email', 'inApp'] as const).map((ch) => (
                  <th
                    key={ch}
                    className="pb-2 text-center font-medium text-[var(--color-text-primary)]/70"
                  >
                    {CHANNEL_LABELS[ch]}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {types.map((type) => (
                <tr key={type} className="border-b border-[var(--color-text-primary)]/5">
                  <td className="py-3 text-[var(--color-text-primary)]">{TYPE_LABELS[type]}</td>
                  {(['push', 'email', 'inApp'] as const).map((ch) => (
                    <td key={ch} className="py-3 text-center">
                      <div className="flex flex-col items-center gap-1">
                        <Switch
                          id={`switch-${type}-${ch}`}
                          checked={prefs.byType[type][ch]}
                          onCheckedChange={(v) => {
                            updateTypeChannel(type, ch, v)
                          }}
                          aria-label={`${TYPE_LABELS[type]} — ${CHANNEL_LABELS[ch] ?? ch} ${prefs.byType[type][ch] ? 'activé' : 'désactivé'}`}
                        />
                        <Label htmlFor={`switch-${type}-${ch}`} className="sr-only">
                          {`${TYPE_LABELS[type]} ${CHANNEL_LABELS[ch] ?? ch} ${prefs.byType[type][ch] ? 'activé' : 'désactivé'}`}
                        </Label>
                      </div>
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* ── Section Par paroisse ── */}
      <section aria-labelledby="paroisse-heading">
        <h2
          id="paroisse-heading"
          className="mb-4 text-xs font-semibold tracking-widest text-[var(--color-text-primary)]/50 uppercase"
        >
          Par paroisse
        </h2>
        <div className="space-y-3">
          {paroisses.map((p) => {
            const slug = p.slug
            const enabled = prefs.byParoisse[slug]?.enabled ?? false
            const id = `paroisse-${slug}`
            return (
              <div
                key={slug}
                className="flex items-center justify-between rounded-lg border border-[var(--color-text-primary)]/10 px-4 py-3"
              >
                <div className="flex items-center gap-3">
                  <span
                    className="inline-block h-3 w-3 rounded-full"
                    style={{ backgroundColor: p.couleur ?? 'currentColor' }}
                    aria-hidden="true"
                  />
                  <Label
                    htmlFor={id}
                    className="text-sm font-medium text-[var(--color-text-primary)]"
                  >
                    {p.nom}
                  </Label>
                </div>
                <Switch
                  id={id}
                  checked={enabled}
                  onCheckedChange={(v) => {
                    updateParoisse(slug, v)
                  }}
                />
              </div>
            )
          })}
        </div>
      </section>

      {/* ── Section Digest ── */}
      <section aria-labelledby="digest-heading">
        <h2
          id="digest-heading"
          className="mb-4 text-xs font-semibold tracking-widest text-[var(--color-text-primary)]/50 uppercase"
        >
          Email digest hebdomadaire
        </h2>
        <div className="flex items-center justify-between rounded-lg border border-[var(--color-text-primary)]/10 px-4 py-3">
          <div>
            <Label
              htmlFor="digest-toggle"
              className="text-sm font-medium text-[var(--color-text-primary)]"
            >
              Recevoir le résumé hebdomadaire
            </Label>
            <p className="text-xs text-[var(--color-text-primary)]/60">
              Reçois chaque mercredi à 21h le résumé de la semaine de tes paroisses.
            </p>
          </div>
          <Switch
            id="digest-toggle"
            checked={prefs.digestEmail.enabled}
            onCheckedChange={(v) => {
              updateDigest(v)
            }}
          />
        </div>
      </section>

      {/* ── Section Quiet Hours ── */}
      <section aria-labelledby="quiet-heading">
        <h2
          id="quiet-heading"
          className="mb-4 text-xs font-semibold tracking-widest text-[var(--color-text-primary)]/50 uppercase"
        >
          Heures silencieuses
        </h2>
        <div className="space-y-4 rounded-lg border border-[var(--color-text-primary)]/10 px-4 py-3">
          <div className="flex items-center justify-between">
            <Label
              htmlFor="quiet-toggle"
              className="text-sm font-medium text-[var(--color-text-primary)]"
            >
              Activer les heures silencieuses
            </Label>
            <Switch
              id="quiet-toggle"
              checked={prefs.quietHours.enabled}
              onCheckedChange={(v) => {
                updateQuietHours('enabled', v)
              }}
            />
          </div>
          {prefs.quietHours.enabled ? (
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label
                  htmlFor="quiet-start"
                  className="mb-1 block text-xs text-[var(--color-text-primary)]/70"
                >
                  Début
                </Label>
                <input
                  id="quiet-start"
                  type="time"
                  value={prefs.quietHours.start}
                  onChange={(e) => {
                    updateQuietHours('start', e.target.value)
                  }}
                  className="w-full rounded-md border border-[var(--color-text-primary)]/20 bg-transparent px-3 py-2 text-sm text-[var(--color-text-primary)] focus:ring-2 focus:ring-[var(--color-primary)] focus:outline-none"
                />
              </div>
              <div>
                <Label
                  htmlFor="quiet-end"
                  className="mb-1 block text-xs text-[var(--color-text-primary)]/70"
                >
                  Fin
                </Label>
                <input
                  id="quiet-end"
                  type="time"
                  value={prefs.quietHours.end}
                  onChange={(e) => {
                    updateQuietHours('end', e.target.value)
                  }}
                  className="w-full rounded-md border border-[var(--color-text-primary)]/20 bg-transparent px-3 py-2 text-sm text-[var(--color-text-primary)] focus:ring-2 focus:ring-[var(--color-primary)] focus:outline-none"
                />
              </div>
            </div>
          ) : null}
          <p className="text-xs text-[var(--color-text-primary)]/60">
            Les notifications push seront différées pendant cette plage horaire. Les notifications
            in-app et email continueront normalement.
          </p>
        </div>
      </section>

      {/* ── Reset + Status ── */}
      <div className="flex items-center justify-between pt-4">
        <button
          type="button"
          onClick={() => {
            setResetDialogOpen(true)
          }}
          className="text-sm text-[var(--color-text-primary)]/60 underline underline-offset-2 hover:text-[var(--color-text-primary)]"
        >
          Réinitialiser les paramètres
        </button>
        <div aria-live="polite" className="text-sm">
          {saveStatus === 'saving' ? (
            <span className="text-[var(--color-text-primary)]/60">Enregistrement…</span>
          ) : null}
          {saveStatus === 'saved' ? (
            <span className="text-[var(--color-primary)]">Modifications enregistrées</span>
          ) : null}
          {saveStatus === 'error' ? (
            <span className="text-red-600">{lastError ?? 'Erreur lors de la sauvegarde'}</span>
          ) : null}
        </div>
      </div>

      {/* ── Reset Dialog ── */}
      <Dialog open={resetDialogOpen} onOpenChange={setResetDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Réinitialiser les paramètres ?</DialogTitle>
            <DialogDescription>
              Cela remplacera toutes vos préférences par les valeurs par défaut. Cette action est
              irréversible.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="mt-4 flex gap-2">
            <DialogClose asChild>
              <button
                type="button"
                className="rounded-lg border border-[var(--color-text-primary)]/20 px-4 py-2 text-sm font-medium text-[var(--color-text-primary)]"
              >
                Annuler
              </button>
            </DialogClose>
            <button
              type="button"
              onClick={handleReset}
              className="rounded-lg bg-[var(--color-primary)] px-4 py-2 text-sm font-medium text-[var(--color-background)]"
            >
              Réinitialiser
            </button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
