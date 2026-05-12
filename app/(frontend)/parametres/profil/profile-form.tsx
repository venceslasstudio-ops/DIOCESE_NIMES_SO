'use client'

import { useCallback } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'

import {
  profileUpdateSchema,
  type ProfileUpdateInput,
  type ProfileMe,
} from '@/lib/profile/profile-schema'
import { useAutoSave } from '@/lib/forms/use-auto-save'
import { SaveIndicator } from './save-indicator'
import { PhotoUploader } from './photo-uploader'
import { BioEditor } from './bio-editor'
import { CustomFieldsEditor } from './custom-fields-editor'
import { UserAvatar } from '@/components/user/user-avatar'
interface ProfileFormProps {
  initialProfile: ProfileMe
  paroisses: { id: number; slug: string; nom: string; couleur: string | null }[]
}

export function ProfileForm({ initialProfile, paroisses }: ProfileFormProps) {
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
    debounceMs: 600,
  })

  const currentParoisseId = watch('paroisse')

  return (
    <form
      aria-labelledby="profil-heading"
      className="space-y-10"
      onSubmit={(e) => {
        e.preventDefault()
      }}
    >
      {/* ── Identité ── */}
      <section className="space-y-4">
        <h2 className="text-lg font-semibold text-[var(--color-text-primary)]">Identité</h2>
        <div className="h-px bg-[var(--color-border)]/40" />

        <div className="flex items-center gap-4">
          <UserAvatar
            user={{
              nom: currentNom,
              photoUrl: currentPhotoUrl,
              photoSaintSlug: currentPhotoSaintSlug,
            }}
            size="lg"
          />
          <div className="flex-1">
            <label
              htmlFor="nom"
              className="mb-1 block text-sm font-medium text-[var(--color-text-primary)]"
            >
              Nom complet
            </label>
            <input
              id="nom"
              {...register('nom')}
              aria-invalid={errors.nom ? 'true' : 'false'}
              aria-describedby={errors.nom ? 'error-nom' : undefined}
              className="w-full rounded-lg border border-[var(--color-border)]/40 bg-[var(--color-surface)] px-3 py-2 text-sm text-[var(--color-text-primary)] outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)]"
            />
            {errors.nom ? (
              <p id="error-nom" className="mt-1 text-xs text-red-500">
                {errors.nom.message}
              </p>
            ) : null}
          </div>
        </div>

        <BioEditor
          value={watch('bio') ?? ''}
          onChange={(v: string | null) => {
            setValue('bio', v, { shouldDirty: true })
          }}
        />
      </section>

      {/* ── Profil public (staff uniquement) ── */}
      {['super-admin', 'pretre', 'contributeur', 'moderateur'].includes(initialProfile.role) ? (
        <section className="space-y-4">
          <h2 className="text-lg font-semibold text-[var(--color-text-primary)]">Profil public</h2>
          <div className="h-px bg-[var(--color-border)]/40" />

          <div className="flex items-center gap-3">
            <input
              id="publicProfile"
              type="checkbox"
              {...register('publicProfile')}
              className="h-4 w-4 rounded border-[var(--color-border)] text-[var(--color-primary)] focus-visible:ring-[var(--focus-ring)]"
            />
            <label
              htmlFor="publicProfile"
              className="text-sm font-medium text-[var(--color-text-primary)]"
            >
              Rendre mon profil public sur /equipe
            </label>
          </div>

          <div>
            <label
              htmlFor="jobTitle"
              className="mb-1 block text-sm font-medium text-[var(--color-text-primary)]"
            >
              Fonction / Titre
            </label>
            <input
              id="jobTitle"
              {...register('jobTitle')}
              placeholder="Ex. Curé de Bethléem, Responsable catéchèse..."
              maxLength={80}
              className="w-full rounded-lg border border-[var(--color-border)]/40 bg-[var(--color-surface)] px-3 py-2 text-sm text-[var(--color-text-primary)] outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)]"
            />
            {errors.jobTitle ? (
              <p className="mt-1 text-xs text-red-500">{errors.jobTitle.message}</p>
            ) : null}
          </div>

          <BioEditor
            value={watch('bioPublique') ?? ''}
            onChange={(v: string | null) => {
              setValue('bioPublique', v, { shouldDirty: true })
            }}
          />
        </section>
      ) : null}

      {/* ── Paroisse ── */}
      <section className="space-y-4">
        <h2 className="text-lg font-semibold text-[var(--color-text-primary)]">Paroisse</h2>
        <div className="h-px bg-[var(--color-border)]/40" />

        <div>
          <label
            htmlFor="paroisse"
            className="mb-1 block text-sm font-medium text-[var(--color-text-primary)]"
          >
            Paroisse principale
          </label>
          <select
            id="paroisse"
            {...register('paroisse', { setValueAs: (v) => (v === '' ? null : Number(v)) })}
            value={currentParoisseId ?? ''}
            className="w-full rounded-lg border border-[var(--color-border)]/40 bg-[var(--color-surface)] px-3 py-2 text-sm text-[var(--color-text-primary)] outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)]"
          >
            <option value="">— Choisir une paroisse —</option>
            {paroisses.map((p) => (
              <option key={p.id} value={p.id}>
                {p.nom}
              </option>
            ))}
          </select>
        </div>
      </section>

      {/* ── Photo de profil ── */}
      <section className="space-y-4">
        <h2 className="text-lg font-semibold text-[var(--color-text-primary)]">Photo de profil</h2>
        <div className="h-px bg-[var(--color-border)]/40" />

        <PhotoUploader
          currentUrl={currentPhotoUrl}
          onUploaded={(url: string) => {
            setValue('photoUrl', url, { shouldDirty: true })
          }}
          onRemove={() => {
            setValue('photoUrl', null, { shouldDirty: true })
          }}
        />
      </section>

      {/* ── Champs facultatifs ── */}
      <section className="space-y-4">
        <h2 className="text-lg font-semibold text-[var(--color-text-primary)]">
          Champs facultatifs
        </h2>
        <div className="h-px bg-[var(--color-border)]/40" />

        <CustomFieldsEditor
          value={watch('champsCustom') ?? null}
          onChange={(v: Record<string, string> | null) => {
            setValue('champsCustom', v, { shouldDirty: true })
          }}
        />
      </section>

      {/* ── Compte (read-only) ── */}
      <section className="space-y-4">
        <h2 className="text-lg font-semibold text-[var(--color-text-primary)]">Compte</h2>
        <div className="h-px bg-[var(--color-border)]/40" />

        <div className="space-y-2 text-sm text-[var(--color-text-primary)]/70">
          <p>
            <span className="font-medium text-[var(--color-text-primary)]/90">Email :</span>{' '}
            {initialProfile.email}
          </p>
          <p>
            <span className="font-medium text-[var(--color-text-primary)]/90">Rôle :</span>{' '}
            {initialProfile.role.replace(/-/g, ' ')}
          </p>
          <p>
            <span className="font-medium text-[var(--color-text-primary)]/90">Inscrit le :</span>{' '}
            {new Date(initialProfile.createdAt).toLocaleDateString('fr-FR')}
          </p>
        </div>
        <a
          href="/parametres/securite"
          className="inline-block text-sm font-medium text-[var(--color-primary)] hover:underline"
        >
          Sécurité du compte →
        </a>
      </section>

      <div className="flex items-center gap-3 pt-4">
        <SaveIndicator state={state} />
      </div>
    </form>
  )
}
