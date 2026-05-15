'use client'

import { useCallback, useEffect, useRef, useState } from 'react'

import type { PrivacyPrefs } from '@/lib/privacy/privacy-schema'

// ── Types ─────────────────────────────────────────────────────
interface BlockedItem {
  id: number
  blockedUserId: number | null
  name: string
  photoUrl?: string | null
  photoSaintSlug?: string | null
  reason?: string | null
  note?: string | null
  createdAt?: string | null
}

interface Props {
  initialPrefs: PrivacyPrefs
  initialBlocked: BlockedItem[]
  paroisseNom: string | null
  acceptedCguVersion: string | null
  acceptedConfidentialiteVersion: string | null
  cguAcceptedAt: string | null | undefined
  cguAcceptedVersion: string | null | undefined
  confAcceptedAt: string | null | undefined
  confAcceptedVersion: string | null | undefined
}

// ── Canvas-faithful radio dot ─────────────────────────────────
function RadioDot({ selected }: { selected: boolean }) {
  return (
    <span
      aria-hidden="true"
      style={{
        width: 20,
        height: 20,
        borderRadius: '50%',
        border: selected ? '5px solid var(--c-secondary)' : '1.5px solid var(--c-border-strong)',
        background: '#fff',
        flexShrink: 0,
        marginTop: 1,
        display: 'inline-block',
      }}
    />
  )
}

// ── Radio row (canvas spec) ────────────────────────────────────
function RadioRow({
  title,
  description,
  selected,
  isLast,
}: {
  title: string
  description: string
  selected: boolean
  isLast?: boolean
}) {
  return (
    <div
      style={{
        padding: '12px 14px',
        borderBottom: isLast ? 'none' : '0.5px solid var(--c-divider)',
        display: 'flex',
        gap: 12,
        alignItems: 'flex-start',
      }}
    >
      <RadioDot selected={selected} />
      <div style={{ flex: 1 }}>
        <div style={{ fontSize: 13.5, fontWeight: 500 }}>{title}</div>
        <div style={{ fontSize: 12, color: 'var(--c-text-muted)' }}>{description}</div>
      </div>
    </div>
  )
}

// ── Section head matching canvas ──────────────────────────────
function SectionHead({ children }: { children: React.ReactNode }) {
  return (
    <div style={{ padding: '20px 0 8px' }}>
      <span
        style={{
          fontSize: 11,
          fontWeight: 600,
          textTransform: 'uppercase',
          letterSpacing: '0.08em',
          color: 'var(--c-text-muted)',
        }}
      >
        {children}
      </span>
    </div>
  )
}

// ── Visibility options ────────────────────────────────────────
const visibilityOptions: {
  value: PrivacyPrefs['profileVisibility']
  label: string
  description: string
}[] = [
  { value: 'private', label: 'Privé', description: 'Seul·e moi peux voir mon profil.' },
  {
    value: 'paroisse',
    label: 'Ma paroisse',
    description: 'Visible par les paroissiens vérifiés de ma paroisse.',
  },
  {
    value: 'verifies',
    label: 'Tous les vérifiés',
    description: 'Visible par tous les paroissiens vérifiés.',
  },
  { value: 'public', label: 'Public', description: 'Visible sans connexion.' },
]

const messagingOptions: {
  value: PrivacyPrefs['messageFromWhom']
  label: string
  description: string
}[] = [
  { value: 'nobody', label: 'Personne', description: 'Désactive complètement la messagerie.' },
  {
    value: 'paroisse',
    label: 'Paroissiens de ma paroisse',
    description: 'Ma paroisse uniquement.',
  },
  {
    value: 'verifies',
    label: 'Tous les vérifiés',
    description: 'Recommandé pour le bénévolat inter-paroisses.',
  },
]

const vieParoisseOptions: {
  value: PrivacyPrefs['vieParoisseDisplay']
  label: string
  description: string
}[] = [
  { value: 'invisible', label: 'Invisible', description: "Ton nom n'apparaît jamais." },
  { value: 'initial', label: 'Initiale du nom', description: '« Marie R. »' },
  { value: 'full', label: 'Nom complet', description: '« Marie Reynaud »' },
]

// ── Avatar for blocked list ───────────────────────────────────
function BlockedAvatar({
  photoUrl,
  photoSaintSlug,
  name,
}: {
  photoUrl?: string | null
  photoSaintSlug?: string | null
  name: string
}) {
  if (photoUrl) {
    return (
      <img
        src={photoUrl}
        alt={name}
        style={{ width: 40, height: 40, borderRadius: '50%', objectFit: 'cover' }}
        loading="lazy"
      />
    )
  }
  if (photoSaintSlug) {
    return (
      <img
        src={`/avatars/saints/${photoSaintSlug}.png`}
        alt={name}
        style={{ width: 40, height: 40, borderRadius: '50%', objectFit: 'cover' }}
        loading="lazy"
      />
    )
  }
  return (
    <div
      style={{
        width: 40,
        height: 40,
        borderRadius: '50%',
        background: 'color-mix(in srgb, var(--c-secondary) 14%, transparent)',
        color: 'var(--c-secondary)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        fontSize: 15,
        fontWeight: 600,
      }}
    >
      {name.charAt(0).toUpperCase()}
    </div>
  )
}

// ── Main component ────────────────────────────────────────────
export function PrivacySettingsClient({
  initialPrefs,
  initialBlocked,
  paroisseNom: _paroisseNom,
  acceptedCguVersion: _acceptedCguVersion,
  acceptedConfidentialiteVersion: _acceptedConfidentialiteVersion,
  cguAcceptedAt: _cguAcceptedAt,
  cguAcceptedVersion: _cguAcceptedVersion,
  confAcceptedAt: _confAcceptedAt,
  confAcceptedVersion: _confAcceptedVersion,
}: Props) {
  const [prefs, setPrefs] = useState<PrivacyPrefs>(initialPrefs)
  const [blocked, setBlocked] = useState<BlockedItem[]>(initialBlocked)
  const [saving, setSaving] = useState(false)
  const [toast, setToast] = useState<string | null>(null)
  const [confirmUnblock, setConfirmUnblock] = useState<number | null>(null)
  const [unblockingId, setUnblockingId] = useState<number | null>(null)
  const toastTimer = useRef<ReturnType<typeof setTimeout> | null>(null)

  const showToast = useCallback((msg: string) => {
    setToast(msg)
    if (toastTimer.current) clearTimeout(toastTimer.current)
    toastTimer.current = setTimeout(() => {
      setToast(null)
    }, 3000)
  }, [])

  const patchPrefs = useCallback(
    async (partial: Partial<PrivacyPrefs>) => {
      setSaving(true)
      try {
        const res = await fetch('/api/preferences/privacy', {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(partial),
        })
        if (!res.ok) throw new Error('Erreur sauvegarde')
        const data: PrivacyPrefs = await res.json()
        setPrefs(data)
        showToast('Préférences enregistrées')
      } catch {
        showToast('Erreur lors de la sauvegarde')
      } finally {
        setSaving(false)
      }
    },
    [showToast],
  )

  const unblockUser = async (id: number) => {
    setUnblockingId(id)
    try {
      const res = await fetch(`/api/blocked-users/${id.toString()}`, { method: 'DELETE' })
      if (res.ok) {
        setBlocked((prev) => prev.filter((b) => b.id !== id))
        showToast('Utilisateur débloqué')
      } else {
        showToast('Erreur lors du déblocage')
      }
    } catch {
      showToast('Erreur lors du déblocage')
    } finally {
      setUnblockingId(null)
      setConfirmUnblock(null)
    }
  }

  useEffect(() => {
    return () => {
      if (toastTimer.current) clearTimeout(toastTimer.current)
    }
  }, [])

  return (
    <div>
      {/* Toast */}
      {toast !== null ? (
        <div
          role="status"
          aria-live="polite"
          style={{
            position: 'fixed',
            bottom: 24,
            left: '50%',
            transform: 'translateX(-50%)',
            zIndex: 50,
            borderRadius: 'var(--r-3)',
            background: 'var(--c-secondary)',
            padding: '8px 16px',
            fontSize: 13,
            fontWeight: 500,
            color: '#fff',
            boxShadow: 'var(--sh-3)',
          }}
        >
          {toast}
        </div>
      ) : null}

      {saving ? (
        <div
          aria-live="polite"
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 40,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            background: 'rgba(0,0,0,0.08)',
          }}
        >
          <div
            style={{
              background: 'var(--c-bg)',
              borderRadius: 'var(--r-3)',
              padding: '8px 16px',
              fontSize: 13,
              boxShadow: 'var(--sh-3)',
            }}
          >
            Enregistrement…
          </div>
        </div>
      ) : null}

      {/* 1 — Visibilité profil */}
      <section aria-labelledby="vis-heading">
        <SectionHead>
          <span id="vis-heading">Visibilité de mon profil</span>
        </SectionHead>
        <div
          className="card"
          style={{ padding: 0, overflow: 'hidden', borderRadius: 'var(--r-3)' }}
        >
          <fieldset style={{ border: 'none', margin: 0, padding: 0 }}>
            <legend className="sr-only">Visibilité de mon profil</legend>
            {visibilityOptions.map((opt, i) => (
              <label
                key={opt.value}
                style={{ display: 'block', cursor: 'pointer' }}
                aria-label={opt.label}
              >
                <input
                  type="radio"
                  name="profileVisibility"
                  value={opt.value}
                  checked={prefs.profileVisibility === opt.value}
                  onChange={() => {
                    void patchPrefs({ profileVisibility: opt.value })
                  }}
                  className="sr-only"
                />
                <RadioRow
                  title={opt.label}
                  description={
                    opt.value === 'paroisse' && _paroisseNom
                      ? `Visible par les paroissiens vérifiés de ${_paroisseNom}.`
                      : opt.description
                  }
                  selected={prefs.profileVisibility === opt.value}
                  isLast={i === visibilityOptions.length - 1}
                />
              </label>
            ))}
          </fieldset>
        </div>
      </section>

      {/* 2 — Messagerie */}
      <section aria-labelledby="msg-heading">
        <SectionHead>
          <span id="msg-heading">Qui peut m&apos;écrire ?</span>
        </SectionHead>
        <div
          className="card"
          style={{ padding: 0, overflow: 'hidden', borderRadius: 'var(--r-3)' }}
        >
          <fieldset style={{ border: 'none', margin: 0, padding: 0 }}>
            <legend className="sr-only">{"Qui peut m'écrire"}</legend>
            {messagingOptions.map((opt, i) => (
              <label
                key={opt.value}
                style={{ display: 'block', cursor: 'pointer' }}
                aria-label={opt.label}
              >
                <input
                  type="radio"
                  name="messageFromWhom"
                  value={opt.value}
                  checked={prefs.messageFromWhom === opt.value}
                  onChange={() => {
                    void patchPrefs({ messageFromWhom: opt.value })
                  }}
                  className="sr-only"
                />
                <RadioRow
                  title={opt.label}
                  description={opt.description}
                  selected={prefs.messageFromWhom === opt.value}
                  isLast={i === messagingOptions.length - 1}
                />
              </label>
            ))}
          </fieldset>
        </div>
      </section>

      {/* 3 — Vie de paroisse */}
      <section aria-labelledby="vie-heading">
        <SectionHead>
          <span id="vie-heading">Affichage dans la vie de paroisse</span>
        </SectionHead>
        <div
          className="card"
          style={{ padding: 0, overflow: 'hidden', borderRadius: 'var(--r-3)' }}
        >
          <fieldset style={{ border: 'none', margin: 0, padding: 0 }}>
            <legend className="sr-only">Affichage dans la vie de paroisse</legend>
            {vieParoisseOptions.map((opt, i) => (
              <label
                key={opt.value}
                style={{ display: 'block', cursor: 'pointer' }}
                aria-label={opt.label}
              >
                <input
                  type="radio"
                  name="vieParoisseDisplay"
                  value={opt.value}
                  checked={prefs.vieParoisseDisplay === opt.value}
                  onChange={() => {
                    void patchPrefs({ vieParoisseDisplay: opt.value })
                  }}
                  className="sr-only"
                />
                <RadioRow
                  title={opt.label}
                  description={opt.description}
                  selected={prefs.vieParoisseDisplay === opt.value}
                  isLast={i === vieParoisseOptions.length - 1}
                />
              </label>
            ))}
          </fieldset>
        </div>
      </section>

      {/* 4 — Personnes bloquées */}
      <section aria-labelledby="blocked-heading">
        <SectionHead>
          <span id="blocked-heading">Personnes bloquées · {blocked.length}</span>
        </SectionHead>
        <div className="card" style={{ padding: 14, borderRadius: 'var(--r-3)' }}>
          {blocked.length === 0 ? (
            <p
              style={{
                textAlign: 'center',
                fontSize: 13,
                color: 'var(--c-text-muted)',
              }}
            >
              Aucune personne bloquée.
            </p>
          ) : (
            <ul style={{ listStyle: 'none', margin: 0, padding: 0 }}>
              {blocked.map((b) => (
                <li
                  key={b.id}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 12,
                    padding: '10px 0',
                    borderBottom: '0.5px solid var(--c-divider)',
                  }}
                >
                  <BlockedAvatar
                    photoUrl={b.photoUrl}
                    photoSaintSlug={b.photoSaintSlug}
                    name={b.name}
                  />
                  <span style={{ flex: 1, fontSize: 13.5, fontWeight: 500 }}>{b.name}</span>
                  {confirmUnblock === b.id ? (
                    <div style={{ display: 'flex', gap: 6 }}>
                      <button
                        type="button"
                        onClick={() => {
                          void unblockUser(b.id)
                        }}
                        disabled={unblockingId === b.id}
                        style={{
                          padding: '6px 12px',
                          borderRadius: 'var(--r-2)',
                          background: 'var(--c-urgent)',
                          color: '#fff',
                          border: 'none',
                          fontSize: 12,
                          fontWeight: 600,
                          cursor: 'pointer',
                          opacity: unblockingId === b.id ? 0.6 : 1,
                        }}
                      >
                        {unblockingId === b.id ? '…' : 'Confirmer'}
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setConfirmUnblock(null)
                        }}
                        style={{
                          padding: '6px 12px',
                          borderRadius: 'var(--r-2)',
                          border: '1px solid var(--c-border-strong)',
                          background: 'transparent',
                          fontSize: 12,
                          cursor: 'pointer',
                          color: 'var(--c-text)',
                        }}
                      >
                        Annuler
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => {
                        setConfirmUnblock(b.id)
                      }}
                      style={{
                        padding: '6px 12px',
                        borderRadius: 'var(--r-2)',
                        border: '1px solid var(--c-border-strong)',
                        background: 'transparent',
                        fontSize: 12,
                        cursor: 'pointer',
                        color: 'var(--c-text)',
                      }}
                    >
                      Débloquer
                    </button>
                  )}
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>

      <div style={{ height: 24 }} />
    </div>
  )
}
