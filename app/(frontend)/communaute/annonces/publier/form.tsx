'use client'

import { useState, useTransition, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { toast } from 'sonner'
import Link from 'next/link'
import Image from 'next/image'

import { publierPetiteAnnonce } from '../../../../../app/actions/publier-petite-annonce'
import { trackEvent } from '../../../../../lib/analytics/plausible'
import { ArrLeft, IconImage, IconSend } from '../../../../../components/design-system/primitives'
import { DatePicker } from '../../../../../components/contributeur/date-picker'
import { paroisseColor } from '../../../../../lib/paroisses/colors'

function chipBtnStyle(selected: boolean): React.CSSProperties {
  return {
    display: 'inline-flex',
    alignItems: 'center',
    gap: 7,
    minHeight: 44,
    padding: '0 16px',
    borderRadius: 9999,
    border: `1px solid ${selected ? 'var(--c-primary)' : 'var(--c-border)'}`,
    background: selected ? 'var(--c-primary)' : 'var(--c-surface)',
    color: selected ? '#fff' : 'var(--c-text)',
    fontSize: 14,
    fontWeight: 500,
    cursor: 'pointer',
    fontFamily: 'inherit',
  }
}

const CATEGORIES = [
  { value: 'don', label: 'Don' },
  { value: 'vente', label: 'Vente' },
  { value: 'recherche', label: 'Recherche' },
  { value: 'service', label: 'Service' },
  { value: 'covoiturage', label: 'Covoiturage' },
  { value: 'colocation-temporaire', label: 'Colocation temporaire' },
  { value: 'aide-bricolage', label: 'Aide bricolage' },
  { value: 'autre', label: 'Autre' },
] as const

const PAROISSES = [
  { value: 'bethleem', label: 'Bethléem' },
  { value: 'notre-dame-des-enfants', label: 'Notre-Dame des Enfants' },
  { value: 'caissargues', label: 'Caissargues' },
  { value: 'saint-pierre', label: 'Saint-Pierre' },
  { value: 'saint-cesaire', label: 'Saint-Césaire' },
]

const schema = z.object({
  titre: z.string().min(3, 'Le titre est requis (min 3 caractères)').max(80, 'Max 80 caractères'),
  description: z
    .string()
    .min(10, 'La description est requise (min 10 caractères)')
    .max(500, 'Max 500 caractères'),
  categorie: z.string().min(1, 'La catégorie est requise'),
  prix: z
    .string()
    .optional()
    .refine((val) => val === undefined || val === '' || (!isNaN(Number(val)) && Number(val) >= 0), {
      message: 'Prix invalide',
    }),
  paroisse: z.string().min(1, 'La paroisse est requise'),
  dateExpiration: z.string().min(1, "La date d'expiration est requise"),
})

type FormData = z.infer<typeof schema>

interface Props {
  defaultParoisse?: string
}

// Inline card wrapper matching canvas card style
function FormCard({ children }: { children: React.ReactNode }) {
  return (
    <div
      style={{
        background: 'var(--c-surface)',
        borderRadius: 'var(--r-3)',
        border: '1px solid var(--c-border)',
        boxShadow: 'var(--sh-1)',
        padding: 14,
        marginTop: 14,
      }}
    >
      {children}
    </div>
  )
}

function MicroLabel({ children }: { children: React.ReactNode }) {
  return (
    <div
      style={{
        fontSize: 10,
        fontWeight: 600,
        textTransform: 'uppercase' as const,
        letterSpacing: 0.08,
        color: 'var(--c-text-muted)',
        marginBottom: 8,
      }}
    >
      {children}
    </div>
  )
}

const inputStyle: React.CSSProperties = {
  width: '100%',
  padding: '10px 12px',
  border: '1px solid var(--c-border)',
  borderRadius: 'var(--r-2)',
  background: 'var(--c-bg)',
  color: 'var(--c-text)',
  fontSize: 14,
  outline: 'none',
  boxSizing: 'border-box' as const,
}

const errorStyle: React.CSSProperties = {
  fontSize: 11.5,
  color: 'var(--c-rouge)',
  marginTop: 5,
}

export default function PublierPetiteAnnonceForm({ defaultParoisse }: Props) {
  const router = useRouter()
  const [isPending, startTransition] = useTransition()
  const [uploading, setUploading] = useState(false)
  const [imageUrl, setImageUrl] = useState<string | null>(null)

  const {
    register,
    handleSubmit,
    setValue,
    watch,
    formState: { errors },
  } = useForm<FormData>({
    resolver: zodResolver(schema),
    defaultValues: {
      titre: '',
      description: '',
      categorie: '',
      prix: '',
      paroisse: defaultParoisse ?? '',
      dateExpiration: '',
    },
  })

  const descriptionValue = watch('description')

  useEffect(() => {
    if (defaultParoisse) {
      setValue('paroisse', defaultParoisse, { shouldValidate: false })
    }
  }, [defaultParoisse, setValue])

  const onSubmit = (formData: FormData) => {
    startTransition(async () => {
      const prixVal = formData.prix ? Number(formData.prix) : null
      const result = await publierPetiteAnnonce({
        titre: formData.titre,
        description: formData.description,
        categorie: formData.categorie,
        prix: prixVal,
        paroisse: formData.paroisse,
        dateExpiration: new Date(formData.dateExpiration).toISOString(),
        image: imageUrl,
      })

      if (result.success) {
        const msg =
          result.statut === 'en_attente'
            ? 'Votre annonce est en attente de modération.'
            : 'Votre annonce a été publiée !'
        toast.success(msg)
        trackEvent('Petite Annonce Published', {
          categorie: formData.categorie,
          paroisse: formData.paroisse,
          hasPhoto: !!imageUrl,
          statut: result.statut,
        })
        router.push(`/communaute/annonces?published=1`)
      } else {
        toast.error(result.error)
      }
    })
  }

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return

    setUploading(true)
    try {
      const form = new FormData()
      form.append('file', file)
      const res = await fetch('/api/upload/petite-annonce', {
        method: 'POST',
        body: form,
      })
      const data = (await res.json()) as { url?: string; error?: string }
      if (res.ok && data.url) {
        setImageUrl(data.url)
        toast.success('Photo uploadée')
      } else {
        toast.error(data.error ?? "Échec de l'upload")
      }
    } catch {
      toast.error("Échec de l'upload")
    } finally {
      setUploading(false)
    }
  }

  const maxDate = new Date()
  maxDate.setDate(maxDate.getDate() + 30)
  const maxDayStr = maxDate.toISOString().slice(0, 10)
  const todayStr = new Date().toISOString().slice(0, 10)
  const dateExpirationValue = watch('dateExpiration')
  const categorieValue = watch('categorie')
  const paroisseValue = watch('paroisse')

  return (
    <div style={{ background: 'var(--c-bg)', minHeight: '100%' }}>
      {/* AppBar */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: 12,
          padding: '8px 12px 12px',
          minHeight: 48,
        }}
      >
        <Link
          href="/communaute/annonces"
          aria-label="Retour aux petites annonces"
          style={{
            width: 36,
            height: 36,
            borderRadius: 18,
            border: 'none',
            background: 'transparent',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            color: 'var(--c-text)',
            textDecoration: 'none',
          }}
        >
          <ArrLeft size={22} />
        </Link>
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ fontSize: 16, fontWeight: 600, lineHeight: 1.2, color: 'var(--c-text)' }}>
            Publier une annonce
          </div>
        </div>
      </div>

      {/* Form */}
      <form
        onSubmit={(e) => {
          void handleSubmit(onSubmit)(e)
        }}
        style={{ padding: '0 20px 96px' }}
      >
        {/* Catégorie — chips (fini le select natif, audit A3) */}
        <FormCard>
          <MicroLabel>Catégorie</MicroLabel>
          <div
            role="radiogroup"
            aria-label="Catégorie"
            style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginTop: 4 }}
          >
            {CATEGORIES.map((cat) => {
              const selected = categorieValue === cat.value
              return (
                <button
                  key={cat.value}
                  type="button"
                  role="radio"
                  aria-checked={selected}
                  style={chipBtnStyle(selected)}
                  onClick={() => {
                    setValue('categorie', cat.value, { shouldValidate: true })
                  }}
                >
                  {cat.label}
                </button>
              )
            })}
          </div>
          {errors.categorie ? <p style={errorStyle}>{errors.categorie.message}</p> : null}
        </FormCard>

        {/* Paroisse — chips à dot couleur */}
        <FormCard>
          <MicroLabel>Paroisse</MicroLabel>
          <div
            role="radiogroup"
            aria-label="Paroisse"
            style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginTop: 4 }}
          >
            {PAROISSES.map((p) => {
              const selected = paroisseValue === p.value
              const dot = paroisseColor(p.value)
              return (
                <button
                  key={p.value}
                  type="button"
                  role="radio"
                  aria-checked={selected}
                  style={chipBtnStyle(selected)}
                  onClick={() => {
                    setValue('paroisse', p.value, { shouldValidate: true })
                  }}
                >
                  {dot ? (
                    <span
                      aria-hidden="true"
                      style={{
                        width: 9,
                        height: 9,
                        borderRadius: 9999,
                        background: selected ? '#fff' : dot,
                      }}
                    />
                  ) : null}
                  {p.label}
                </button>
              )
            })}
          </div>
          {errors.paroisse ? <p style={errorStyle}>{errors.paroisse.message}</p> : null}
        </FormCard>

        {/* Titre */}
        <FormCard>
          <MicroLabel>Titre</MicroLabel>
          <label
            htmlFor="titre"
            style={{ position: 'absolute', width: 1, height: 1, overflow: 'hidden' }}
          >
            Titre
          </label>
          <input
            id="titre"
            placeholder="Titre de votre annonce"
            style={inputStyle}
            {...register('titre')}
          />
          {errors.titre ? <p style={errorStyle}>{errors.titre.message}</p> : null}
        </FormCard>

        {/* Description */}
        <FormCard>
          <MicroLabel>Description</MicroLabel>
          <label
            htmlFor="description"
            style={{ position: 'absolute', width: 1, height: 1, overflow: 'hidden' }}
          >
            Description
          </label>
          <textarea
            id="description"
            placeholder="Décrivez votre annonce..."
            maxLength={500}
            rows={4}
            style={{
              ...inputStyle,
              resize: 'none' as const,
              fontFamily: 'inherit',
            }}
            {...register('description')}
          />
          <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 4 }}>
            <span style={{ fontSize: 11, color: 'var(--c-text-muted)' }}>
              {descriptionValue.length}/500
            </span>
            {errors.description ? (
              <span style={errorStyle}>{errors.description.message}</span>
            ) : null}
          </div>
        </FormCard>

        {/* Image */}
        <FormCard>
          <MicroLabel>Image (optionnel)</MicroLabel>
          <label
            htmlFor="photo"
            style={{ position: 'absolute', width: 1, height: 1, overflow: 'hidden' }}
          >
            Image
          </label>
          <div style={{ display: 'flex', gap: 12, alignItems: 'flex-start' }}>
            {imageUrl ? (
              <div
                style={{
                  width: 90,
                  height: 90,
                  borderRadius: 'var(--r-2)',
                  overflow: 'hidden',
                  flexShrink: 0,
                }}
              >
                <Image
                  src={imageUrl}
                  alt="Aperçu"
                  width={90}
                  height={90}
                  style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                />
              </div>
            ) : (
              <div
                style={{
                  width: 90,
                  height: 90,
                  borderRadius: 'var(--r-2)',
                  background: 'var(--c-neutral-100)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexShrink: 0,
                }}
                aria-hidden="true"
              >
                <IconImage size={24} color="var(--c-text-muted)" />
              </div>
            )}
            <div style={{ flex: 1 }}>
              <input
                id="photo"
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={(e) => {
                  void handleFileChange(e)
                }}
                disabled={uploading}
                style={{ fontSize: 13, color: 'var(--c-text)' }}
              />
              {uploading ? (
                <p style={{ fontSize: 11.5, color: 'var(--c-text-muted)', marginTop: 4 }}>
                  Upload en cours...
                </p>
              ) : null}
            </div>
          </div>
        </FormCard>

        {/* Prix */}
        <FormCard>
          <MicroLabel>Prix (optionnel)</MicroLabel>
          <label
            htmlFor="prix"
            style={{ position: 'absolute', width: 1, height: 1, overflow: 'hidden' }}
          >
            Prix en euros
          </label>
          <input
            id="prix"
            type="number"
            min={0}
            placeholder="Ex : 40 · laisser vide si sans prix"
            style={inputStyle}
            {...register('prix')}
          />
          {errors.prix ? <p style={errorStyle}>{errors.prix.message}</p> : null}
        </FormCard>

        {/* Date expiration */}
        <FormCard>
          <MicroLabel>Date d&apos;expiration</MicroLabel>
          <DatePicker
            id="dateExpiration"
            value={dateExpirationValue}
            onChange={(v) => {
              setValue('dateExpiration', v, { shouldValidate: true })
            }}
            min={todayStr}
            max={maxDayStr}
            placeholder="Choisir une date"
            aria-invalid={errors.dateExpiration ? true : undefined}
          />
          <p style={{ fontSize: 11, color: 'var(--c-text-muted)', marginTop: 4 }}>
            Maximum 30 jours à partir d&apos;aujourd&apos;hui.
          </p>
          {errors.dateExpiration ? <p style={errorStyle}>{errors.dateExpiration.message}</p> : null}
        </FormCard>

        {/* Submit */}
        <button
          type="submit"
          disabled={isPending || uploading}
          style={{
            marginTop: 20,
            width: '100%',
            padding: '14px 0',
            borderRadius: 'var(--r-3)',
            border: 'none',
            background: isPending || uploading ? 'var(--c-neutral-300)' : 'var(--c-secondary)',
            color: '#fff',
            fontSize: 15,
            fontWeight: 600,
            cursor: isPending || uploading ? 'not-allowed' : 'pointer',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 8,
          }}
        >
          <IconSend size={16} />
          {isPending ? 'Publication...' : 'Publier mon annonce'}
        </button>
      </form>
    </div>
  )
}
