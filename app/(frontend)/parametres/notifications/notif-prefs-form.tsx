'use client'

import * as React from 'react'
import { toast } from 'sonner'

import type { Paroisse } from '@/payload-types'
import type { NotifPrefs, NotificationType } from '@/lib/notifications/notif-prefs-schema'
import { getDefaultNotifPrefs } from '@/lib/notifications/notif-prefs-schema'
import { paroisseColor } from '../../../../lib/paroisses/colors'

// ── Canvas-faithful design tokens ──────────────────────────────
const PARISH_COLORS: Record<string, string> = {
  bethleem: 'var(--p-bethleem)',
  nde: 'var(--p-nde)',
  caissargues: 'var(--p-caissargues)',
  stpierre: 'var(--p-stpierre)',
  stcesaire: 'var(--p-stcesaire)',
  'notre-dame-des-enfants': 'var(--p-nde)',
  'saint-pierre': 'var(--p-stpierre)',
  'saint-cesaire': 'var(--p-stcesaire)',
}

function getParishColor(slug: string): string {
  return PARISH_COLORS[slug] ?? 'var(--c-secondary)'
}

// ── Inline Switch matching canvas exactly ──────────────────────
function CanvasSwitch({
  on,
  onChange,
  ariaLabel,
}: {
  on: boolean
  onChange: (v: boolean) => void
  ariaLabel: string
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      aria-label={ariaLabel}
      onClick={() => {
        onChange(!on)
      }}
      style={{
        width: 40,
        height: 24,
        borderRadius: 9999,
        background: on ? 'var(--c-secondary)' : 'var(--c-neutral-200)',
        position: 'relative',
        border: 'none',
        cursor: 'pointer',
        flexShrink: 0,
        transition: 'background .15s',
      }}
    >
      <span
        style={{
          position: 'absolute',
          top: 2,
          ...(on ? { right: 2 } : { left: 2 }),
          width: 20,
          height: 20,
          borderRadius: '50%',
          background: '#fff',
          boxShadow: 'var(--sh-1)',
          transition: 'left .15s, right .15s',
        }}
      />
    </button>
  )
}

// ── Types label ───────────────────────────────────────────────
const TYPE_LABELS: Record<NotificationType, string> = {
  annonces: 'Annonces',
  homelies: 'Homélies',
  evenements: 'Événements',
  missions: 'Missions bénévolat',
  intentions: 'Intentions',
  commentaires: 'Commentaires',
  messages: 'Messages privés',
  vieParoisse: 'Vie paroissiale',
}

type SaveStatus = 'idle' | 'saving' | 'saved' | 'error'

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
  const [lastError, setLastError] = React.useState<string | null>(null)

  const prevPrefsRef = React.useRef<NotifPrefs>(prefs)
  const abortRef = React.useRef<AbortController | null>(null)
  const saveTimerRef = React.useRef<ReturnType<typeof setTimeout> | null>(null)

  const persist = React.useCallback(async (nextPrefs: NotifPrefs, partial?: unknown) => {
    setSaveStatus('saving')
    setLastError(null)

    if (abortRef.current) abortRef.current.abort()
    abortRef.current = new AbortController()

    // Toast unique réutilisé : loading → success/error
    const toastId = toast.loading('Enregistrement…')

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
      const saved: NotifPrefs = await res.json()
      setPrefs(saved)
      prevPrefsRef.current = saved
      setSaveStatus('saved')
      toast.success('Préférences enregistrées', { id: toastId, duration: 1500 })
      window.setTimeout(() => {
        setSaveStatus((s) => (s === 'saved' ? 'idle' : s))
      }, 2000)
    } catch (err) {
      if (err instanceof Error && err.name === 'AbortError') {
        // Annulé par un save plus récent : dismiss silencieux du loading.
        toast.dismiss(toastId)
        return
      }
      const message = err instanceof Error ? err.message : 'Erreur inconnue'
      setLastError(message)
      setSaveStatus('error')
      setPrefs(prevPrefsRef.current)
      toast.error('Modification non enregistrée', {
        id: toastId,
        description: message,
      })
    }
  }, [])

  const scheduleSave = React.useCallback(
    (nextPrefs: NotifPrefs, partial?: unknown) => {
      if (saveTimerRef.current) clearTimeout(saveTimerRef.current)
      saveTimerRef.current = setTimeout(() => void persist(nextPrefs, partial), 600)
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
      byType: { ...prefs.byType, [type]: { ...prefs.byType[type], [channel]: value } },
    }
    setPrefs(next)
    prevPrefsRef.current = prefs
    scheduleSave(next, { byType: { [type]: { [channel]: value } } })
  }

  const updateParoisse = (slug: string, enabled: boolean) => {
    const next: NotifPrefs = {
      ...prefs,
      byParoisse: { ...prefs.byParoisse, [slug]: { enabled } },
    }
    setPrefs(next)
    prevPrefsRef.current = prefs
    scheduleSave(next, { byParoisse: { [slug]: { enabled } } })
  }

  const updateDigest = (enabled: boolean) => {
    const next: NotifPrefs = { ...prefs, digestEmail: { ...prefs.digestEmail, enabled } }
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

  const types = Object.keys(TYPE_LABELS) as NotificationType[]

  // ── Save subtitle ─────────────────────────────────────────────
  const subtitle =
    saveStatus === 'saving'
      ? 'Enregistrement…'
      : saveStatus === 'error'
        ? (lastError ?? 'Erreur')
        : 'Enregistré ✓'

  return (
    <div>
      {/* AppBar subtitle live region (visible via page subtitle prop) */}
      <p className="sr-only" aria-live="polite">
        {subtitle}
      </p>

      {/* ── Section types ─────────────────────────────────────── */}
      <section aria-labelledby="notif-types-heading" style={{ marginBottom: 0 }}>
        <div
          id="notif-types-heading"
          style={{
            display: 'flex',
            alignItems: 'baseline',
            justifyContent: 'space-between',
            padding: '20px 0 8px',
          }}
        >
          <span
            style={{
              fontSize: 11,
              fontWeight: 600,
              textTransform: 'uppercase',
              letterSpacing: '0.08em',
              color: 'var(--c-text-muted)',
            }}
          >
            Quels types ?
          </span>
        </div>

        <div
          className="card"
          style={{ padding: 0, overflow: 'hidden', borderRadius: 'var(--r-3)' }}
        >
          {/* Header row */}
          <div
            style={{
              padding: '8px 14px',
              background: 'var(--c-neutral-100)',
              display: 'flex',
              gap: 12,
              fontSize: 10,
              fontWeight: 600,
              textTransform: 'uppercase',
              letterSpacing: '0.06em',
              color: 'var(--c-text-muted)',
            }}
          >
            <span style={{ flex: 1 }}>Type</span>
            <span style={{ width: 50, textAlign: 'center' }}>Push</span>
            <span style={{ width: 50, textAlign: 'center' }}>Email</span>
          </div>

          {types.map((type, i) => (
            <div
              key={type}
              style={{
                display: 'flex',
                alignItems: 'center',
                padding: '12px 14px',
                borderBottom: i < types.length - 1 ? '0.5px solid var(--c-divider)' : 'none',
                gap: 12,
              }}
            >
              <span style={{ flex: 1, fontSize: 13.5 }}>{TYPE_LABELS[type]}</span>
              <span style={{ width: 50, display: 'flex', justifyContent: 'center' }}>
                <CanvasSwitch
                  on={prefs.byType[type].push}
                  onChange={(v) => {
                    updateTypeChannel(type, 'push', v)
                  }}
                  ariaLabel={`${TYPE_LABELS[type]} — Push ${prefs.byType[type].push ? 'activé' : 'désactivé'}`}
                />
              </span>
              <span style={{ width: 50, display: 'flex', justifyContent: 'center' }}>
                <CanvasSwitch
                  on={prefs.byType[type].email}
                  onChange={(v) => {
                    updateTypeChannel(type, 'email', v)
                  }}
                  ariaLabel={`${TYPE_LABELS[type]} — Email ${prefs.byType[type].email ? 'activé' : 'désactivé'}`}
                />
              </span>
            </div>
          ))}
        </div>
      </section>

      {/* ── Section paroisses ─────────────────────────────────── */}
      <section aria-labelledby="notif-paroisses-heading">
        <div
          id="notif-paroisses-heading"
          style={{
            display: 'flex',
            alignItems: 'baseline',
            padding: '20px 0 8px',
          }}
        >
          <span
            style={{
              fontSize: 11,
              fontWeight: 600,
              textTransform: 'uppercase',
              letterSpacing: '0.08em',
              color: 'var(--c-text-muted)',
            }}
          >
            Quelles paroisses ?
          </span>
        </div>

        <div
          className="card"
          style={{ padding: 0, overflow: 'hidden', borderRadius: 'var(--r-3)' }}
        >
          {paroisses.map((p, i) => {
            const slug = p.slug
            const enabled = prefs.byParoisse[slug]?.enabled ?? false
            const color = paroisseColor(slug) ?? getParishColor(slug)
            return (
              <div
                key={slug}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  padding: '12px 14px',
                  borderBottom: i < paroisses.length - 1 ? '0.5px solid var(--c-divider)' : 'none',
                }}
              >
                <span
                  style={{
                    width: 8,
                    height: 8,
                    borderRadius: '50%',
                    background: color,
                    marginRight: 10,
                    flexShrink: 0,
                  }}
                  aria-hidden="true"
                />
                <span style={{ flex: 1, fontSize: 13.5 }}>{p.nom}</span>
                <CanvasSwitch
                  on={enabled}
                  onChange={(v) => {
                    updateParoisse(slug, v)
                  }}
                  ariaLabel={`${p.nom} — notifications ${enabled ? 'activées' : 'désactivées'}`}
                />
              </div>
            )
          })}
        </div>
      </section>

      {/* ── Digest hebdo ─────────────────────────────────────── */}
      <section aria-labelledby="notif-digest-heading">
        <div style={{ padding: '20px 0 8px' }}>
          <span
            id="notif-digest-heading"
            style={{
              fontSize: 11,
              fontWeight: 600,
              textTransform: 'uppercase',
              letterSpacing: '0.08em',
              color: 'var(--c-text-muted)',
            }}
          >
            Digest hebdo
          </span>
        </div>
        <div className="card" style={{ padding: 14, borderRadius: 'var(--r-3)' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <div>
              <div style={{ fontSize: 14, fontWeight: 600 }}>Email du mercredi</div>
              <div style={{ fontSize: 12, color: 'var(--c-text-muted)' }}>Envoyé à 21h</div>
            </div>
            <CanvasSwitch
              on={prefs.digestEmail.enabled}
              onChange={updateDigest}
              ariaLabel={`Digest hebdomadaire ${prefs.digestEmail.enabled ? 'activé' : 'désactivé'}`}
            />
          </div>
        </div>
      </section>

      {/* ── Heures calmes ────────────────────────────────────── */}
      <section aria-labelledby="notif-quiet-heading">
        <div style={{ padding: '20px 0 8px' }}>
          <span
            id="notif-quiet-heading"
            style={{
              fontSize: 11,
              fontWeight: 600,
              textTransform: 'uppercase',
              letterSpacing: '0.08em',
              color: 'var(--c-text-muted)',
            }}
          >
            Heures calmes
          </span>
        </div>
        <div className="card" style={{ padding: 14, borderRadius: 'var(--r-3)' }}>
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              marginBottom: 12,
            }}
          >
            <span style={{ fontSize: 13.5 }}>Pas de push entre…</span>
            <CanvasSwitch
              on={prefs.quietHours.enabled}
              onChange={(v) => {
                updateQuietHours('enabled', v)
              }}
              ariaLabel={`Heures calmes ${prefs.quietHours.enabled ? 'activées' : 'désactivées'}`}
            />
          </div>
          <div style={{ display: 'flex', gap: 8 }}>
            {/* DÉBUT */}
            <label
              htmlFor="quiet-start"
              style={{
                flex: 1,
                padding: 12,
                borderRadius: 'var(--r-2)',
                background: 'var(--c-neutral-100)',
                textAlign: 'center',
                cursor: 'pointer',
              }}
            >
              <div style={{ fontSize: 10, color: 'var(--c-text-muted)' }}>DÉBUT</div>
              {prefs.quietHours.enabled ? (
                <input
                  id="quiet-start"
                  type="time"
                  value={prefs.quietHours.start}
                  onChange={(e) => {
                    updateQuietHours('start', e.target.value)
                  }}
                  style={{
                    fontSize: 18,
                    fontWeight: 600,
                    fontFamily: 'var(--ff-mono)',
                    marginTop: 2,
                    background: 'transparent',
                    border: 'none',
                    textAlign: 'center',
                    width: '100%',
                    color: 'var(--c-text)',
                    cursor: 'pointer',
                  }}
                  aria-label="Heure de début des heures calmes"
                />
              ) : (
                <div
                  style={{
                    fontSize: 18,
                    fontWeight: 600,
                    fontFamily: 'var(--ff-mono)',
                    marginTop: 2,
                    color: 'var(--c-text-muted)',
                  }}
                >
                  {prefs.quietHours.start}
                </div>
              )}
            </label>

            {/* FIN */}
            <label
              htmlFor="quiet-end"
              style={{
                flex: 1,
                padding: 12,
                borderRadius: 'var(--r-2)',
                background: 'var(--c-neutral-100)',
                textAlign: 'center',
                cursor: 'pointer',
              }}
            >
              <div style={{ fontSize: 10, color: 'var(--c-text-muted)' }}>FIN</div>
              {prefs.quietHours.enabled ? (
                <input
                  id="quiet-end"
                  type="time"
                  value={prefs.quietHours.end}
                  onChange={(e) => {
                    updateQuietHours('end', e.target.value)
                  }}
                  style={{
                    fontSize: 18,
                    fontWeight: 600,
                    fontFamily: 'var(--ff-mono)',
                    marginTop: 2,
                    background: 'transparent',
                    border: 'none',
                    textAlign: 'center',
                    width: '100%',
                    color: 'var(--c-text)',
                    cursor: 'pointer',
                  }}
                  aria-label="Heure de fin des heures calmes"
                />
              ) : (
                <div
                  style={{
                    fontSize: 18,
                    fontWeight: 600,
                    fontFamily: 'var(--ff-mono)',
                    marginTop: 2,
                    color: 'var(--c-text-muted)',
                  }}
                >
                  {prefs.quietHours.end}
                </div>
              )}
            </label>
          </div>
        </div>
      </section>

      {/* Spacer + error */}
      {saveStatus === 'error' && lastError !== null ? (
        <p style={{ fontSize: 12, color: 'var(--c-urgent)', marginTop: 12 }} role="alert">
          {lastError}
        </p>
      ) : null}
      <div style={{ height: 24 }} />
    </div>
  )
}
