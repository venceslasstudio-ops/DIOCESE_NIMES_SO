'use client'

import { useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { toast } from 'sonner'
import Link from 'next/link'
import Image from 'next/image'

import { modifierPetiteAnnonce } from '../../../../../../app/actions/modifier-petite-annonce'
import {
  ArrLeft,
  IconImage,
  IconCheck,
} from '../../../../../../components/design-system/primitives'

const schema = z.object({
  titre: z.string().min(3, 'Le titre est requis (min 3 caractères)').max(80, 'Max 80 caractères'),
  description: z
    .string()
    .min(10, 'La description est requise (min 10 caractères)')
    .max(500, 'Max 500 caractères'),
})

type FormData = z.infer<typeof schema>

interface Props {
  slug: string
  annonce: {
    id: number | string
    titre: string
    description: string
    image?: string | null
  }
}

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

export default function ModifierPetiteAnnonceForm({ slug, annonce }: Props) {
  const router = useRouter()
  const [isPending, startTransition] = useTransition()
  const [uploading, setUploading] = useState(false)
  const [imageUrl, setImageUrl] = useState<string | null>(annonce.image ?? null)

  const {
    register,
    handleSubmit,
    watch,
    formState: { errors },
  } = useForm<FormData>({
    resolver: zodResolver(schema),
    defaultValues: {
      titre: annonce.titre,
      description: annonce.description,
    },
  })

  const descriptionValue = watch('description')

  const onSubmit = (formData: FormData) => {
    startTransition(async () => {
      const result = await modifierPetiteAnnonce({
        id: annonce.id,
        titre: formData.titre,
        description: formData.description,
        image: imageUrl,
      })

      if (result.success) {
        toast.success('Votre annonce a été modifiée.')
        router.push(`/communaute/annonces/${slug}`)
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
      const data: { url?: string; error?: string } = await res.json()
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
          href={`/communaute/annonces/${slug}`}
          aria-label="Retour à l'annonce"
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
            Modifier mon annonce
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
          <MicroLabel>Image</MicroLabel>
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
          <IconCheck size={16} />
          {isPending ? 'Enregistrement...' : 'Enregistrer les modifications'}
        </button>

        <Link
          href={`/communaute/annonces/${slug}`}
          style={{
            display: 'block',
            textAlign: 'center',
            marginTop: 14,
            fontSize: 13,
            color: 'var(--c-text-muted)',
            textDecoration: 'none',
          }}
        >
          Annuler
        </Link>
      </form>
    </div>
  )
}
