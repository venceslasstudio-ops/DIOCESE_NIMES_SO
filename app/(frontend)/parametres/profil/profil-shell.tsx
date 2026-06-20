'use client'

import { useCallback, useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import Link from 'next/link'

import {
  profileUpdateSchema,
  type ProfileUpdateInput,
  type ProfileMe,
} from '@/lib/profile/profile-schema'
import { useAutoSave } from '@/lib/forms/use-auto-save'
import { trackEvent } from '@/lib/analytics/plausible'
import { UserAvatar } from '@/components/user/user-avatar'
import { paroisseColor } from '../../../../lib/paroisses/colors'

interface ProfilShellProps {
  initialProfile: ProfileMe
  paroisses: { id: number; slug: string; nom: string; couleur: string | null }[]
}

/** Maps paroisse nom → CSS variable couleur */
const PAROISSE_COLOR_MAP: Record<string, string> = {
  Bethléem: 'var(--p-bethleem)',
  'Notre-Dame des Enfants': 'var(--p-nde)',
  Caissargues: 'var(--p-caissargues)',
  'Saint-Pierre': 'var(--p-stpierre)',
  'Saint-Césaire': 'var(--p-stcesaire)',
}

function getParoisseCouleur(nom: string | null | undefined): string {
  if (!nom) return 'var(--c-secondary)'
  return PAROISSE_COLOR_MAP[nom] ?? 'var(--c-secondary)'
}

export function ProfilShell({ initialProfile, paroisses }: ProfilShellProps) {
  const {
    register,
    watch,
    setValue,
    formState: { errors },
  } = useForm<ProfileUpdateInput>({
    resolver: zodResolver(profileUpdateSchema),
    defaultValues: {
      nom: initialProfile.nom,
      bio: initialProfile.bio,
      bioPublique: initialProfile.bioPublique,
      jobTitle: initialProfile.jobTitle,
      publicProfile: initialProfile.publicProfile,
      paroisse: initialProfile.paroisse?.id ?? null,
      photoUrl: initialProfile.photoUrl,
      photoSaintSlug: initialProfile.photoSaintSlug,
      champsCustom: initialProfile.champsCustom,
    },
  })

  const currentNom = watch('nom') ?? initialProfile.nom
  const currentPhotoUrl = watch('photoUrl') ?? null
  const currentPhotoSaintSlug = watch('photoSaintSlug') ?? null
  const currentBio = watch('bio') ?? ''
  const currentParoisseId = watch('paroisse')
  const bioCount = currentBio.length

  const handleSave = useCallback(async (patch: Partial<ProfileUpdateInput>) => {
    const res = await fetch('/api/profile/me', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(patch),
    })
    if (!res.ok) {
      const data = (await res.json().catch(() => ({ error: 'Erreur' }))) as { error?: string }
      throw new Error(data.error ?? 'Erreur lors de la sauvegarde')
    }
  }, [])

  const values = watch()
  const { state } = useAutoSave<ProfileUpdateInput>({
    values,
    onSave: handleSave,
    debounceMs: 500,
  })

  /* ─── Paroisse selection state ─── */
  const [paroisseOpen, setParoisseOpen] = useState(false)
  const selectedParoisse =
    paroisses.find((p) => p.id === currentParoisseId) ?? initialProfile.paroisse ?? null

  /* ─── Photo upload ─── */
  const [uploading, setUploading] = useState(false)

  const handleFileChange = useCallback(
    async (file: File) => {
      if (file.size > 3 * 1024 * 1024) return
      setUploading(true)
      try {
        const formData = new FormData()
        formData.set('file', file)
        const res = await fetch('/api/profile/photo', { method: 'POST', body: formData })
        if (!res.ok) throw new Error('Upload échoué')
        const { url } = (await res.json()) as { url: string }
        setValue('photoUrl', url, { shouldDirty: true })
        trackEvent('Profile Photo Uploaded')
      } catch (err) {
        console.error('Upload error:', err)
      } finally {
        setUploading(false)
      }
    },
    [setValue],
  )

  const saveIndicatorLabel =
    state === 'saving'
      ? 'Enregistrement...'
      : state === 'saved'
        ? 'Enregistré ✓'
        : state === 'error'
          ? 'Erreur'
          : ''

  const showIndicator = state !== 'idle'

  return (
    <form
      aria-labelledby="profil-heading"
      style={{ padding: '0 16px', paddingBottom: 112 }}
      onSubmit={(e) => {
        e.preventDefault()
      }}
    >
      {/* ── AppBar subtitle (save indicator) ── */}
      {/* The AppBar is rendered by the layout; we use a portal-like approach via
          a visually-accessible status, and also show the indicator near the avatar */}

      {/* ── Avatar centered ── */}
      <div style={{ display: 'flex', justifyContent: 'center', padding: '14px 0 8px' }}>
        <div style={{ position: 'relative' }}>
          <UserAvatar
            user={{
              nom: currentNom,
              photoUrl: currentPhotoUrl,
              photoSaintSlug: currentPhotoSaintSlug,
            }}
            size="xl"
          />
          <label
            htmlFor="photo-upload-input"
            aria-label={uploading ? 'Envoi en cours…' : 'Changer la photo de profil'}
            style={{
              position: 'absolute',
              bottom: 2,
              right: 2,
              width: 32,
              height: 32,
              borderRadius: 16,
              background: 'var(--c-secondary)',
              color: '#fff',
              border: '3px solid var(--c-bg)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              cursor: 'pointer',
            }}
          >
            <svg
              width={16}
              height={16}
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth={1.6}
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M12 5v14M5 12h14" />
            </svg>
            <input
              id="photo-upload-input"
              type="file"
              accept="image/jpeg,image/png,image/webp"
              className="sr-only"
              onChange={(e) => {
                const file = e.target.files?.[0]
                if (file) void handleFileChange(file)
              }}
            />
          </label>
        </div>
      </div>

      {/* Save indicator (accessible live region) */}
      <div
        role="status"
        aria-live="polite"
        aria-atomic="true"
        style={{
          textAlign: 'center',
          fontSize: 12,
          color: state === 'error' ? 'var(--c-urgent)' : 'var(--c-secondary)',
          textDecoration: state === 'saved' ? 'none' : 'none',
          marginTop: 4,
          minHeight: 18,
          opacity: showIndicator ? 1 : 0,
          transition: 'opacity 0.3s',
        }}
      >
        {saveIndicatorLabel}
      </div>

      {/* Link to saint avatar */}
      <div style={{ textAlign: 'center', marginTop: 6 }}>
        <Link
          href="/parametres/profil/saint"
          style={{
            fontSize: 12,
            color: 'var(--c-secondary)',
            textDecoration: 'underline',
          }}
        >
          Choisir un avatar saint
        </Link>
      </div>

      {/* ── Nom + Bio card ── */}
      <div className="card" style={{ marginTop: 18, padding: 14 }}>
        <label className="micro" htmlFor="nom">
          Nom complet
        </label>
        <input
          id="nom"
          {...register('nom')}
          aria-invalid={errors.nom ? 'true' : 'false'}
          style={{
            display: 'block',
            width: '100%',
            marginTop: 4,
            padding: '10px 0',
            fontSize: 14.5,
            background: 'transparent',
            border: 'none',
            borderBottom: '1px solid var(--c-divider)',
            outline: 'none',
            color: 'var(--c-text)',
          }}
        />
        {errors.nom ? (
          <p style={{ marginTop: 4, fontSize: 11, color: 'var(--c-urgent)' }}>
            {errors.nom.message}
          </p>
        ) : null}

        <div style={{ marginTop: 14 }}>
          <label className="micro" htmlFor="bio">
            Bio
          </label>
          <textarea
            id="bio"
            rows={4}
            maxLength={500}
            value={currentBio}
            onChange={(e) => {
              setValue('bio', e.target.value || null, { shouldDirty: true })
            }}
            placeholder="Quelques mots sur vous…"
            style={{
              display: 'block',
              width: '100%',
              marginTop: 4,
              fontSize: 14,
              lineHeight: 1.5,
              color: 'var(--c-text-secondary)',
              background: 'transparent',
              border: 'none',
              outline: 'none',
              resize: 'none',
            }}
          />
          <div
            style={{
              marginTop: 8,
              textAlign: 'right',
              fontSize: 11,
              color: 'var(--c-text-faint)',
              fontVariantNumeric: 'tabular-nums',
              fontFamily: 'var(--ff-mono)',
            }}
          >
            {bioCount} / 500
          </div>
        </div>
      </div>

      {/* ── Paroisse card ── */}
      <div className="card" style={{ marginTop: 10, padding: 14 }}>
        <div className="micro" id="paroisse-label" style={{ color: 'var(--c-text-muted)' }}>
          Paroisse principale
        </div>
        <button
          type="button"
          aria-labelledby="paroisse-label"
          aria-haspopup="listbox"
          aria-expanded={paroisseOpen}
          onClick={() => {
            setParoisseOpen((v) => !v)
          }}
          style={{
            marginTop: 8,
            display: 'flex',
            alignItems: 'center',
            gap: 8,
            width: '100%',
            background: 'transparent',
            border: 'none',
            padding: 0,
            cursor: 'pointer',
          }}
        >
          <span
            style={{
              width: 8,
              height: 8,
              borderRadius: '50%',
              background: getParoisseCouleur(selectedParoisse?.nom),
              flexShrink: 0,
            }}
          />
          <span
            style={{
              fontSize: 14,
              fontWeight: 500,
              flex: 1,
              textAlign: 'left',
              color: 'var(--c-text)',
            }}
          >
            {selectedParoisse?.nom ?? '— Choisir —'}
          </span>
          <svg
            width={16}
            height={16}
            viewBox="0 0 24 24"
            fill="none"
            stroke="var(--c-text-muted)"
            strokeWidth={1.6}
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <path d="m6 9 6 6 6-6" />
          </svg>
        </button>

        {paroisseOpen ? (
          <ul
            role="listbox"
            aria-labelledby="paroisse-label"
            style={{
              marginTop: 8,
              borderTop: '0.5px solid var(--c-divider)',
              listStyle: 'none',
              padding: 0,
            }}
          >
            {paroisses.map((p) => (
              <li
                key={p.id}
                role="option"
                aria-selected={p.id === currentParoisseId}
                onClick={() => {
                  setValue('paroisse', p.id, { shouldDirty: true })
                  setParoisseOpen(false)
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    setValue('paroisse', p.id, { shouldDirty: true })
                    setParoisseOpen(false)
                  }
                }}
                tabIndex={0}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 8,
                  padding: '10px 0',
                  cursor: 'pointer',
                  borderBottom: '0.5px solid var(--c-divider)',
                }}
              >
                <span
                  style={{
                    width: 8,
                    height: 8,
                    borderRadius: '50%',
                    background: paroisseColor(p.slug) ?? getParoisseCouleur(p.nom),
                    flexShrink: 0,
                  }}
                />
                <span style={{ fontSize: 14, color: 'var(--c-text)' }}>{p.nom}</span>
                {p.id === currentParoisseId ? (
                  <svg
                    width={14}
                    height={14}
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="var(--c-secondary)"
                    strokeWidth={2}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    style={{ marginLeft: 'auto' }}
                    aria-hidden="true"
                  >
                    <path d="M5 12.5 9.5 17 19 7" />
                  </svg>
                ) : null}
              </li>
            ))}
          </ul>
        ) : null}
      </div>

      {/* ── Lecture seule ── */}
      <div className="micro" style={{ color: 'var(--c-text-muted)', padding: '20px 0 8px' }}>
        Lecture seule
      </div>
      <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
        <div
          style={{
            padding: '12px 14px',
            borderBottom: '0.5px solid var(--c-divider)',
            display: 'flex',
            justifyContent: 'space-between',
            gap: 16,
            fontSize: 13.5,
          }}
        >
          <span style={{ color: 'var(--c-text-muted)', flexShrink: 0 }}>Email</span>
          <span style={{ minWidth: 0, textAlign: 'right', wordBreak: 'break-word' }}>
            {initialProfile.email}
          </span>
        </div>
        <div
          style={{
            padding: '12px 14px',
            borderBottom: '0.5px solid var(--c-divider)',
            display: 'flex',
            justifyContent: 'space-between',
            gap: 16,
            fontSize: 13.5,
          }}
        >
          <span style={{ color: 'var(--c-text-muted)', flexShrink: 0 }}>Rôle</span>
          <span style={{ textTransform: 'capitalize', textAlign: 'right' }}>
            {initialProfile.role.replace(/-/g, ' ')}
          </span>
        </div>
        <div
          style={{
            padding: '12px 14px',
            display: 'flex',
            justifyContent: 'space-between',
            gap: 16,
            fontSize: 13.5,
          }}
        >
          <span style={{ color: 'var(--c-text-muted)', flexShrink: 0 }}>Inscrit·e depuis</span>
          <span>
            {new Date(initialProfile.createdAt).toLocaleDateString('fr-FR', {
              month: 'long',
              year: 'numeric',
            })}
          </span>
        </div>
      </div>
    </form>
  )
}
