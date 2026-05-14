'use client'

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import Link from 'next/link'

import type { PrivacyPrefs } from '@/lib/privacy/privacy-schema'
import { isSpeechRecognitionSupported } from '@/lib/voice-search/capability'
import {
  Eye,
  Lock,
  MessageCircle,
  Users,
  Cookie,
  FileText,
  ShieldCheck,
  ChevronRight,
  X,
  Mic,
} from 'lucide-react'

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

const visibilityOptions: {
  value: PrivacyPrefs['profileVisibility']
  label: string
  description: string
}[] = [
  {
    value: 'private',
    label: 'Privé',
    description: 'Personne ne voit ton profil. Tu restes dans la communauté mais en silencieux.',
  },
  {
    value: 'paroisse',
    label: 'Ma paroisse',
    description: 'Seuls les membres vérifiés de ta paroisse te voient.',
  },
  {
    value: 'verifies',
    label: 'Tous les vérifiés',
    description: 'Tous les utilisateurs vérifiés peuvent te voir.',
  },
  {
    value: 'public',
    label: 'Public',
    description:
      'Visible sur internet (référencement Google). Recommandé pour les responsables EAP/prêtres.',
  },
]

const messagingOptions: {
  value: PrivacyPrefs['messageFromWhom']
  label: string
  description: string
}[] = [
  {
    value: 'nobody',
    label: 'Personne',
    description:
      'Tu ne pourras pas recevoir de message mais les modérateurs peuvent toujours te contacter.',
  },
  {
    value: 'paroisse',
    label: 'Ma paroisse',
    description: "Seuls les membres vérifiés de ta paroisse peuvent t'écrire.",
  },
  {
    value: 'verifies',
    label: 'Tous les vérifiés',
    description: "Tous les utilisateurs vérifiés peuvent t'envoyer un message.",
  },
]

const vieParoisseOptions: {
  value: PrivacyPrefs['vieParoisseDisplay']
  label: string
  description: string
}[] = [
  {
    value: 'invisible',
    label: 'Invisible',
    description: "Mon nom n'apparaît pas dans Vie Paroisse.",
  },
  {
    value: 'initial',
    label: 'Initiales',
    description: 'Exemple : "M. D." (initiale prénom + initiale nom).',
  },
  { value: 'full', label: 'Nom complet', description: 'Exemple : "Marc Dupont".' },
]

function trackPlausible(event: string, props?: Record<string, unknown>) {
  if (typeof window !== 'undefined' && 'plausible' in window) {
    const fn = (window as unknown as Record<string, unknown>).plausible
    if (typeof fn === 'function') {
      ;(fn as (event: string, props?: { props?: Record<string, unknown> }) => void)(
        event,
        props ? { props } : undefined,
      )
    }
  }
}

function useFocusTrap(active: boolean) {
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!active) return
    const container = ref.current
    if (!container) return

    const focusable = container.querySelectorAll<HTMLElement>(
      'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])',
    )
    const first = focusable[0]
    const last = focusable[focusable.length - 1]

    if (first) first.focus()

    function onKeyDown(e: KeyboardEvent) {
      if (e.key !== 'Tab') return
      if (focusable.length === 0) return
      if (e.shiftKey) {
        if (document.activeElement === first) {
          e.preventDefault()
          last?.focus()
        }
      } else {
        if (document.activeElement === last) {
          e.preventDefault()
          first?.focus()
        }
      }
    }

    container.addEventListener('keydown', onKeyDown)
    return () => {
      container.removeEventListener('keydown', onKeyDown)
    }
  }, [active])

  return ref
}

function Avatar({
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
        className="h-10 w-10 rounded-full object-cover"
        loading="lazy"
      />
    )
  }
  if (photoSaintSlug) {
    return (
      <img
        src={`/avatars/saints/${photoSaintSlug}.png`}
        alt={name}
        className="h-10 w-10 rounded-full object-cover"
        loading="lazy"
      />
    )
  }
  return (
    <div className="flex h-10 w-10 items-center justify-center rounded-full bg-[var(--color-primary)]/10 text-sm font-medium text-[var(--color-primary)]">
      {name.charAt(0).toUpperCase()}
    </div>
  )
}

function VoiceSearchToggle() {
  const [enabled, setEnabled] = useState(() => {
    if (typeof window === 'undefined') return true
    const stored = localStorage.getItem('voiceSearchEnabled')
    return stored === null ? true : stored === 'true'
  })
  const [supported, setSupported] = useState<boolean | null>(null)

  useEffect(() => {
    setSupported(isSpeechRecognitionSupported())
  }, [])

  const handleToggle = useCallback(() => {
    if (!supported) return
    const next = !enabled
    setEnabled(next)
    try {
      localStorage.setItem('voiceSearchEnabled', String(next))
    } catch {
      /* ignore */
    }
  }, [enabled, supported])

  const disabled = supported === false

  return (
    <div className="flex flex-col items-end gap-1">
      <button
        type="button"
        role="switch"
        aria-checked={disabled ? false : enabled}
        aria-disabled={disabled}
        aria-label={
          disabled
            ? 'Recherche vocale indisponible dans ce navigateur'
            : 'Activer la recherche vocale'
        }
        onClick={handleToggle}
        disabled={disabled}
        className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
          disabled
            ? 'cursor-not-allowed bg-[var(--color-text-primary)]/10'
            : enabled
              ? 'bg-[var(--color-primary)]'
              : 'bg-[var(--color-text-primary)]/20'
        }`}
      >
        <span
          className={`inline-block h-4 w-4 transform rounded-full bg-white shadow transition-transform ${
            !disabled && enabled ? 'translate-x-6' : 'translate-x-1'
          }`}
        />
      </button>
      {disabled ? (
        <p className="max-w-[220px] text-right text-[11px] leading-tight text-[var(--color-text-primary)]/60">
          Non disponible dans Firefox. Utilisez Chrome ou Safari pour la dictée.
        </p>
      ) : null}
    </div>
  )
}

export function PrivacySettingsClient({
  initialPrefs,
  initialBlocked,
  paroisseNom,
  acceptedCguVersion,
  acceptedConfidentialiteVersion,
  cguAcceptedAt,
  cguAcceptedVersion,
  confAcceptedAt,
  confAcceptedVersion,
}: Props) {
  const [prefs, setPrefs] = useState<PrivacyPrefs>(initialPrefs)
  const [blocked, setBlocked] = useState<BlockedItem[]>(initialBlocked)
  const [saving, setSaving] = useState(false)
  const [toast, setToast] = useState<string | null>(null)
  const [showWhoSeesMe, setShowWhoSeesMe] = useState(false)
  const [whoSeesMeData, setWhoSeesMeData] = useState<{
    visibleTo: string
    estimatedCount: number
  } | null>(null)
  const toastTimer = useRef<ReturnType<typeof setTimeout> | null>(null)
  const [unblockingId, setUnblockingId] = useState<number | null>(null)
  const [confirmUnblock, setConfirmUnblock] = useState<number | null>(null)
  const visibilitySectionRef = useRef<HTMLElement | null>(null)
  const modalRef = useFocusTrap(showWhoSeesMe)

  const showToast = useCallback((msg: string) => {
    setToast(msg)
    if (toastTimer.current) clearTimeout(toastTimer.current)
    toastTimer.current = setTimeout(() => {
      setToast(null)
    }, 3000)
  }, [])

  const patchPrefs = useCallback(
    async (partial: Partial<PrivacyPrefs>, section?: string) => {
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
        if (section) {
          trackPlausible('Privacy Updated', { section })
        }
      } catch {
        showToast('Erreur lors de la sauvegarde')
      } finally {
        setSaving(false)
      }
    },
    [showToast],
  )

  const handleVisibilityChange = (v: PrivacyPrefs['profileVisibility']) => {
    void patchPrefs({ profileVisibility: v }, 'visibility')
  }

  const handleMessagingChange = (v: PrivacyPrefs['messageFromWhom']) => {
    void patchPrefs({ messageFromWhom: v }, 'messaging')
  }

  const handleVieParoisseChange = (v: PrivacyPrefs['vieParoisseDisplay']) => {
    void patchPrefs({ vieParoisseDisplay: v }, 'vie-paroisse')
  }

  const handleToggle = (key: keyof PrivacyPrefs, value: boolean) => {
    void patchPrefs({ [key]: value }, key)
  }

  const handleCookieToggle = (key: 'analytics' | 'preferences', value: boolean) => {
    void patchPrefs({ cookies: { ...prefs.cookies, [key]: value } }, 'cookies')
  }

  const openWhoSeesMe = async () => {
    setShowWhoSeesMe(true)
    try {
      const res = await fetch('/api/preferences/privacy/who-sees-me')
      if (res.ok) {
        const data: { visibleTo: string; estimatedCount: number } = await res.json()
        setWhoSeesMeData(data)
      }
    } catch {
      // ignore
    }
  }

  const unblockUser = async (id: number) => {
    setUnblockingId(id)
    try {
      const res = await fetch(`/api/blocked-users/${id.toString()}`, { method: 'DELETE' })
      if (res.ok) {
        setBlocked((prev) => prev.filter((b) => b.id !== id))
        showToast('Utilisateur débloqué')
        trackPlausible('User Unblocked')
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

  const visibilityLabel = useMemo(
    () =>
      visibilityOptions.find((o) => o.value === prefs.profileVisibility)?.label ?? 'Ma paroisse',
    [prefs.profileVisibility],
  )

  return (
    <div className="space-y-10">
      {/* Toast */}
      {toast !== null ? (
        <div className="fixed bottom-6 left-1/2 z-50 -translate-x-1/2 rounded-lg bg-[var(--color-primary)] px-4 py-2 text-sm font-medium text-[var(--color-background)] shadow-lg transition-opacity">
          {toast}
        </div>
      ) : null}

      {/* Section 1 : Visibilité profil */}
      <section ref={visibilitySectionRef} aria-labelledby="visibility-heading">
        <h2
          id="visibility-heading"
          className="mb-3 flex items-center gap-2 text-lg font-semibold text-[var(--color-text-primary)]"
        >
          <Eye size={20} aria-hidden="true" />
          Visibilité de mon profil
        </h2>
        <fieldset className="space-y-3">
          <legend className="sr-only">Visibilité de mon profil</legend>
          {visibilityOptions.map((opt) => (
            <label
              key={opt.value}
              aria-label={opt.label}
              className={`flex cursor-pointer items-start gap-3 rounded-xl border p-4 transition-colors ${
                prefs.profileVisibility === opt.value
                  ? 'border-[var(--color-primary)] bg-[var(--color-primary)]/5'
                  : 'border-[var(--color-border)]/20 bg-[var(--color-surface)]/30'
              }`}
            >
              <input
                type="radio"
                name="profileVisibility"
                value={opt.value}
                checked={prefs.profileVisibility === opt.value}
                onChange={() => {
                  handleVisibilityChange(opt.value)
                }}
                className="mt-1 h-4 w-4 accent-[var(--color-primary)]"
              />
              <div>
                <span className="block text-sm font-medium text-[var(--color-text-primary)]">
                  {opt.label}
                </span>
                <span className="block text-xs text-[var(--color-text-primary)]/60">
                  {opt.description}
                </span>
              </div>
            </label>
          ))}
        </fieldset>
        <p className="mt-3 text-xs text-[var(--color-text-primary)]/50">
          Tu peux toujours commenter et participer — ce paramètre n&apos;affecte que ce que les
          autres voient de toi.
        </p>
        <button
          type="button"
          onClick={() => {
            void openWhoSeesMe()
          }}
          className="mt-2 inline-flex items-center gap-1 text-sm text-[var(--color-primary)] hover:underline"
        >
          <Eye size={16} aria-hidden="true" />
          Qui me voit en ce moment ?
        </button>
      </section>

      {/* Section 2 : Messagerie */}
      <section aria-labelledby="messaging-heading">
        <h2
          id="messaging-heading"
          className="mb-3 flex items-center gap-2 text-lg font-semibold text-[var(--color-text-primary)]"
        >
          <MessageCircle size={20} aria-hidden="true" />
          Messagerie privée
        </h2>
        <fieldset className="space-y-3">
          <legend className="sr-only">Messagerie privée</legend>
          {messagingOptions.map((opt) => (
            <label
              key={opt.value}
              aria-label={opt.label}
              className={`flex cursor-pointer items-start gap-3 rounded-xl border p-4 transition-colors ${
                prefs.messageFromWhom === opt.value
                  ? 'border-[var(--color-primary)] bg-[var(--color-primary)]/5'
                  : 'border-[var(--color-border)]/20 bg-[var(--color-surface)]/30'
              }`}
            >
              <input
                type="radio"
                name="messageFromWhom"
                value={opt.value}
                checked={prefs.messageFromWhom === opt.value}
                onChange={() => {
                  handleMessagingChange(opt.value)
                }}
                className="mt-1 h-4 w-4 accent-[var(--color-primary)]"
              />
              <div>
                <span className="block text-sm font-medium text-[var(--color-text-primary)]">
                  {opt.label}
                </span>
                <span className="block text-xs text-[var(--color-text-primary)]/60">
                  {opt.description}
                </span>
              </div>
            </label>
          ))}
        </fieldset>
      </section>

      {/* Section 3 : Vie de la paroisse */}
      <section aria-labelledby="vieparoisse-heading">
        <h2
          id="vieparoisse-heading"
          className="mb-3 flex items-center gap-2 text-lg font-semibold text-[var(--color-text-primary)]"
        >
          <Users size={20} aria-hidden="true" />
          Vie de la paroisse
        </h2>
        <fieldset className="space-y-3">
          <legend className="sr-only">Affichage dans la vie de la paroisse</legend>
          {vieParoisseOptions.map((opt) => (
            <label
              key={opt.value}
              aria-label={opt.label}
              className={`flex cursor-pointer items-start gap-3 rounded-xl border p-4 transition-colors ${
                prefs.vieParoisseDisplay === opt.value
                  ? 'border-[var(--color-primary)] bg-[var(--color-primary)]/5'
                  : 'border-[var(--color-border)]/20 bg-[var(--color-surface)]/30'
              }`}
            >
              <input
                type="radio"
                name="vieParoisseDisplay"
                value={opt.value}
                checked={prefs.vieParoisseDisplay === opt.value}
                onChange={() => {
                  handleVieParoisseChange(opt.value)
                }}
                className="mt-1 h-4 w-4 accent-[var(--color-primary)]"
              />
              <div>
                <span className="block text-sm font-medium text-[var(--color-text-primary)]">
                  {opt.label}
                </span>
                <span className="block text-xs text-[var(--color-text-primary)]/60">
                  {opt.description}
                </span>
              </div>
            </label>
          ))}
        </fieldset>
        <p className="mt-3 text-xs text-[var(--color-text-primary)]/50">
          Ces choix s&apos;appliquent aux décès, mariages et baptêmes te concernant ou concernant ta
          famille proche, après consentement explicite au moment de la publication.
        </p>
      </section>

      {/* Section 4 : Annuaire & bénévolat */}
      <section aria-labelledby="directory-heading">
        <h2
          id="directory-heading"
          className="mb-3 flex items-center gap-2 text-lg font-semibold text-[var(--color-text-primary)]"
        >
          <Users size={20} aria-hidden="true" />
          Annuaire et bénévolat
        </h2>
        <div className="space-y-3">
          <div className="flex items-center justify-between rounded-xl border border-[var(--color-border)]/20 bg-[var(--color-surface)]/30 p-4 opacity-60">
            <div>
              <p className="text-sm font-medium text-[var(--color-text-primary)]">
                Apparaître dans l&apos;annuaire des membres
              </p>
              <p className="text-xs text-[var(--color-text-primary)]/60">Disponible bientôt (v2)</p>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={false}
              aria-disabled="true"
              className="relative inline-flex h-6 w-11 items-center rounded-full bg-[var(--color-text-primary)]/20 transition-colors"
              disabled
            >
              <span className="inline-block h-4 w-4 translate-x-1 transform rounded-full bg-white shadow transition-transform" />
            </button>
          </div>

          <label
            aria-label="Mes prises de mission de bénévolat sont visibles"
            className="flex cursor-pointer items-center justify-between rounded-xl border border-[var(--color-border)]/20 bg-[var(--color-surface)]/30 p-4"
          >
            <div>
              <p className="text-sm font-medium text-[var(--color-text-primary)]">
                Mes prises de mission de bénévolat sont visibles
              </p>
            </div>
            <input
              type="checkbox"
              checked={prefs.showInBenevolatBoard}
              onChange={(e) => {
                handleToggle('showInBenevolatBoard', e.target.checked)
              }}
              className="h-5 w-5 accent-[var(--color-primary)]"
            />
          </label>

          <label
            aria-label="Accepter les commentaires sur mes publications"
            className="flex cursor-pointer items-center justify-between rounded-xl border border-[var(--color-border)]/20 bg-[var(--color-surface)]/30 p-4"
          >
            <div>
              <p className="text-sm font-medium text-[var(--color-text-primary)]">
                J&apos;accepte les commentaires sur mes publications
              </p>
            </div>
            <input
              type="checkbox"
              checked={prefs.allowComments}
              onChange={(e) => {
                handleToggle('allowComments', e.target.checked)
              }}
              className="h-5 w-5 accent-[var(--color-primary)]"
            />
          </label>
        </div>
      </section>

      {/* Section 5 : Personnes bloquées */}
      <section aria-labelledby="blocked-heading">
        <h2
          id="blocked-heading"
          className="mb-3 flex items-center gap-2 text-lg font-semibold text-[var(--color-text-primary)]"
        >
          <Lock size={20} aria-hidden="true" />
          Personnes bloquées
        </h2>
        {blocked.length === 0 ? (
          <div className="rounded-xl border border-[var(--color-border)]/20 bg-[var(--color-surface)]/30 p-6 text-center">
            <p className="text-sm text-[var(--color-text-primary)]/60">
              Tu n&apos;as bloqué personne. Pour bloquer un utilisateur, ouvre son profil et clique
              sur ⋮ → Bloquer.
            </p>
          </div>
        ) : (
          <ul className="space-y-2">
            {blocked.map((b) => (
              <li
                key={b.id}
                className="flex items-center justify-between rounded-xl border border-[var(--color-border)]/20 bg-[var(--color-surface)]/30 p-3"
              >
                <div className="flex items-center gap-3">
                  <Avatar photoUrl={b.photoUrl} photoSaintSlug={b.photoSaintSlug} name={b.name} />
                  <div>
                    <p className="text-sm font-medium text-[var(--color-text-primary)]">{b.name}</p>
                    {b.reason !== null && b.reason !== undefined ? (
                      <p className="text-xs text-[var(--color-text-primary)]/50 capitalize">
                        {b.reason.replace('_', ' ')}
                      </p>
                    ) : null}
                  </div>
                </div>
                {confirmUnblock === b.id ? (
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        void unblockUser(b.id)
                      }}
                      disabled={unblockingId === b.id}
                      className="rounded-lg bg-red-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-red-700 disabled:opacity-50"
                    >
                      {unblockingId === b.id ? 'Déblocage…' : 'Confirmer'}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setConfirmUnblock(null)
                      }}
                      className="rounded-lg border border-[var(--color-border)] px-3 py-1.5 text-xs text-[var(--color-text-primary)]"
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
                    className="rounded-lg border border-[var(--color-border)] px-3 py-1.5 text-xs text-[var(--color-text-primary)] transition-colors hover:bg-[var(--color-surface)]"
                  >
                    Débloquer
                  </button>
                )}
              </li>
            ))}
          </ul>
        )}
      </section>

      {/* Section 6 : Cookies */}
      <section aria-labelledby="cookies-heading">
        <h2
          id="cookies-heading"
          className="mb-3 flex items-center gap-2 text-lg font-semibold text-[var(--color-text-primary)]"
        >
          <Cookie size={20} aria-hidden="true" />
          Cookies
        </h2>
        <div className="space-y-3">
          <div className="flex items-center justify-between rounded-xl border border-[var(--color-border)]/20 bg-[var(--color-surface)]/30 p-4">
            <div>
              <p className="text-sm font-medium text-[var(--color-text-primary)]">
                Analytique (Plausible)
              </p>
              <p className="text-xs text-[var(--color-text-primary)]/60">
                Notre analytique respecte ta vie privée (pas de cookie, anonyme). Ce toggle
                désactive l&apos;envoi de tout événement.
              </p>
            </div>
            <input
              type="checkbox"
              checked={prefs.cookies.analytics}
              onChange={(e) => {
                handleCookieToggle('analytics', e.target.checked)
              }}
              className="h-5 w-5 accent-[var(--color-primary)]"
            />
          </div>

          <div className="flex items-center justify-between rounded-xl border border-[var(--color-border)]/20 bg-[var(--color-surface)]/30 p-4 opacity-60">
            <div>
              <p className="text-sm font-medium text-[var(--color-text-primary)]">
                Préférences (obligatoire)
              </p>
              <p className="text-xs text-[var(--color-text-primary)]/60">
                Cookie thème et locale — toujours nécessaire au fonctionnement du site.
              </p>
            </div>
            <input
              type="checkbox"
              checked
              disabled
              aria-disabled="true"
              className="h-5 w-5 accent-[var(--color-primary)]"
            />
          </div>
        </div>
      </section>

      {/* Section 6b : Recherche vocale */}
      <section aria-labelledby="voice-search-heading">
        <h2
          id="voice-search-heading"
          className="mb-3 flex items-center gap-2 text-lg font-semibold text-[var(--color-text-primary)]"
        >
          <Mic size={20} aria-hidden="true" />
          Recherche vocale
        </h2>
        <div className="space-y-3">
          <div className="flex items-center justify-between rounded-xl border border-[var(--color-border)]/20 bg-[var(--color-surface)]/30 p-4">
            <div>
              <p className="text-sm font-medium text-[var(--color-text-primary)]">
                Activer la recherche vocale
              </p>
              <p className="text-xs text-[var(--color-text-primary)]/60">
                Un bouton micro apparaîtra dans la barre de recherche.
              </p>
            </div>
            <VoiceSearchToggle />
          </div>

          <div className="rounded-xl border border-[var(--color-border)]/20 bg-[var(--color-surface)]/30 p-4">
            <p className="text-xs leading-relaxed text-[var(--color-text-primary)]/70">
              La recherche vocale utilise l&apos;API standard de votre navigateur (Web Speech API).
              Selon le navigateur, l&apos;audio peut être traité localement (Safari, Firefox) ou
              envoyé temporairement aux serveurs du navigateur pour transcription (Chrome — serveurs
              Google). Aucune donnée audio n&apos;est envoyée à nos serveurs Paroisse Nîmes
              Sud-Ouest. Pour désactiver complètement, refusez l&apos;accès au micro ou utilisez
              Safari/Firefox.
            </p>
          </div>
        </div>
      </section>

      {/* Section 7 : Consentements */}
      <section aria-labelledby="consents-heading">
        <h2
          id="consents-heading"
          className="mb-3 flex items-center gap-2 text-lg font-semibold text-[var(--color-text-primary)]"
        >
          <FileText size={20} aria-hidden="true" />
          Documents légaux acceptés
        </h2>
        <div className="space-y-3 rounded-xl border border-[var(--color-border)]/20 bg-[var(--color-surface)]/30 p-4">
          <div>
            <p className="text-sm font-medium text-[var(--color-text-primary)]">
              Conditions générales d&apos;utilisation
            </p>
            <p className="text-xs text-[var(--color-text-primary)]/60">
              {cguAcceptedAt && cguAcceptedVersion
                ? `Version ${cguAcceptedVersion} acceptée le ${new Date(cguAcceptedAt).toLocaleDateString('fr-FR', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' })}`
                : acceptedCguVersion
                  ? `Version ${acceptedCguVersion}`
                  : 'Non acceptées'}
            </p>
          </div>
          <div>
            <p className="text-sm font-medium text-[var(--color-text-primary)]">
              Politique de confidentialité
            </p>
            <p className="text-xs text-[var(--color-text-primary)]/60">
              {confAcceptedAt && confAcceptedVersion
                ? `Version ${confAcceptedVersion} acceptée le ${new Date(confAcceptedAt).toLocaleDateString('fr-FR', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' })}`
                : acceptedConfidentialiteVersion
                  ? `Version ${acceptedConfidentialiteVersion}`
                  : 'Non acceptée'}
            </p>
          </div>
          <div className="flex gap-3 pt-2">
            <Link href="/cgu" className="text-xs text-[var(--color-primary)] hover:underline">
              Voir les CGU
            </Link>
            <Link
              href="/politique-de-confidentialite"
              className="text-xs text-[var(--color-primary)] hover:underline"
            >
              Voir la politique
            </Link>
            <Link
              href="/mentions-legales"
              className="text-xs text-[var(--color-primary)] hover:underline"
            >
              Voir les mentions légales
            </Link>
          </div>
        </div>
      </section>

      {/* Section 8 : Mes données */}
      <section aria-labelledby="data-heading">
        <h2
          id="data-heading"
          className="mb-3 flex items-center gap-2 text-lg font-semibold text-[var(--color-text-primary)]"
        >
          <ShieldCheck size={20} aria-hidden="true" />
          Mes données
        </h2>
        <div className="space-y-2">
          <Link
            href="/parametres/compte/export"
            className="flex items-center justify-between rounded-xl border border-[var(--color-border)]/20 bg-[var(--color-surface)]/30 p-4 transition-colors hover:bg-[var(--color-surface)]/50"
          >
            <span className="text-sm font-medium text-[var(--color-text-primary)]">
              Exporter mes données (RGPD)
            </span>
            <ChevronRight
              size={16}
              className="text-[var(--color-text-primary)]/40"
              aria-hidden="true"
            />
          </Link>
          <Link
            href="/parametres/compte/supprimer"
            className="flex items-center justify-between rounded-xl border border-red-200/30 bg-red-50/30 p-4 transition-colors hover:bg-red-50/50"
          >
            <span className="text-sm font-medium text-red-700">Supprimer mon compte</span>
            <ChevronRight size={16} className="text-red-400" aria-hidden="true" />
          </Link>
        </div>
      </section>

      {/* Modal : Qui me voit */}
      {showWhoSeesMe ? (
        <div
          ref={modalRef}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="who-sees-me-title"
        >
          <button
            type="button"
            aria-label="Fermer la modale"
            className="absolute inset-0 cursor-default"
            onClick={() => {
              setShowWhoSeesMe(false)
            }}
            onKeyDown={(e) => {
              if (e.key === 'Escape') {
                setShowWhoSeesMe(false)
              }
            }}
          />
          <div className="w-full max-w-md rounded-2xl bg-[var(--color-background)] p-6 shadow-xl">
            <div className="mb-4 flex items-center justify-between">
              <h3
                id="who-sees-me-title"
                className="text-lg font-semibold text-[var(--color-text-primary)]"
              >
                Qui me voit ?
              </h3>
              <button
                type="button"
                onClick={() => {
                  setShowWhoSeesMe(false)
                }}
                tabIndex={0}
                className="rounded-lg p-1 text-[var(--color-text-primary)]/50 hover:bg-[var(--color-surface)]"
                aria-label="Fermer"
              >
                <X size={18} />
              </button>
            </div>

            <div className="space-y-4">
              <div className="rounded-xl bg-[var(--color-primary)]/5 p-4 text-center">
                <p className="text-sm text-[var(--color-text-primary)]/70">Mode courant</p>
                <p className="text-lg font-semibold text-[var(--color-text-primary)]">
                  {visibilityLabel}
                </p>
                {paroisseNom !== null && prefs.profileVisibility === 'paroisse' ? (
                  <p className="text-xs text-[var(--color-text-primary)]/60">
                    Membres vérifiés de {paroisseNom}
                  </p>
                ) : null}
              </div>

              {whoSeesMeData !== null ? (
                <p className="text-center text-sm text-[var(--color-text-primary)]/70">
                  {whoSeesMeData.estimatedCount === -1
                    ? 'Visible publiquement sur internet.'
                    : `Environ ${whoSeesMeData.estimatedCount.toString()} personne${whoSeesMeData.estimatedCount > 1 ? 's' : ''} peuvent voir ton profil.`}
                </p>
              ) : null}

              <div className="rounded-xl border border-[var(--color-border)]/20 p-3 text-sm">
                <div className="flex justify-between py-1">
                  <span className="text-[var(--color-text-primary)]/60">Profil visible</span>
                  <span className="font-medium text-[var(--color-text-primary)]">
                    {prefs.profileVisibility === 'private'
                      ? 'Non'
                      : prefs.profileVisibility === 'public'
                        ? 'Oui (public)'
                        : 'Restreint'}
                  </span>
                </div>
                <div className="flex justify-between py-1">
                  <span className="text-[var(--color-text-primary)]/60">Recevoir messages</span>
                  <span className="font-medium text-[var(--color-text-primary)]">
                    {prefs.messageFromWhom === 'nobody' ? 'Non' : 'Oui'}
                  </span>
                </div>
                <div className="flex justify-between py-1">
                  <span className="text-[var(--color-text-primary)]/60">
                    Apparaître dans Vie Paroisse
                  </span>
                  <span className="font-medium text-[var(--color-text-primary)] capitalize">
                    {prefs.vieParoisseDisplay === 'initial'
                      ? 'Initiales'
                      : prefs.vieParoisseDisplay}
                  </span>
                </div>
              </div>
            </div>

            <div className="mt-6 flex gap-2">
              <button
                type="button"
                onClick={() => {
                  setShowWhoSeesMe(false)
                  visibilitySectionRef.current?.scrollIntoView({
                    behavior: 'smooth',
                    block: 'start',
                  })
                }}
                className="flex-1 rounded-lg border border-[var(--color-border)] py-2 text-sm font-medium text-[var(--color-text-primary)] transition-colors hover:bg-[var(--color-surface)]"
              >
                Modifier
              </button>
              <button
                type="button"
                onClick={() => {
                  setShowWhoSeesMe(false)
                }}
                className="flex-1 rounded-lg bg-[var(--color-primary)] py-2 text-sm font-medium text-[var(--color-background)]"
              >
                Fermer
              </button>
            </div>
          </div>
        </div>
      ) : null}

      {saving ? (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/10">
          <div className="rounded-lg bg-[var(--color-background)] px-4 py-2 text-sm shadow-lg">
            Enregistrement…
          </div>
        </div>
      ) : null}
    </div>
  )
}
