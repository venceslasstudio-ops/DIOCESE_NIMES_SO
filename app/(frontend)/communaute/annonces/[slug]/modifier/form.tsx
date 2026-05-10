'use client'

import { useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { toast } from 'sonner'
import Link from 'next/link'

import { modifierPetiteAnnonce } from '../../../../../../app/actions/modifier-petite-annonce'
import { Button } from '../../../../../../components/ui/button'
import { Input } from '../../../../../../components/ui/input'
import { Label } from '../../../../../../components/ui/label'
import { Textarea } from '../../../../../../components/ui/textarea'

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

  return (
    <div className="mx-auto max-w-2xl px-4 py-6">
      <div className="mb-6">
        <Link
          href="/communaute/annonces"
          className="text-muted-foreground hover:text-foreground inline-flex items-center gap-1.5 text-sm transition-colors"
        >
          <span aria-hidden="true">←</span>
          Retour aux petites annonces
        </Link>
      </div>

      <h1 className="font-display text-3xl font-semibold tracking-tight sm:text-4xl">
        Modifier mon annonce
      </h1>

      <form
        onSubmit={(e) => {
          void handleSubmit(onSubmit)(e)
        }}
        className="mt-8 space-y-6"
      >
        <div className="space-y-2">
          <Label htmlFor="titre">Titre</Label>
          <Input id="titre" placeholder="Titre de votre annonce" {...register('titre')} />
          {errors.titre ? (
            <p className="text-sm text-destructive">{errors.titre.message}</p>
          ) : null}
        </div>

        <div className="space-y-2">
          <Label htmlFor="description">Description</Label>
          <Textarea
            id="description"
            placeholder="Décrivez votre annonce..."
            className="min-h-[120px] resize-none"
            maxLength={500}
            {...register('description')}
          />
          <div className="flex justify-between text-xs text-muted-foreground">
            <span>{descriptionValue.length}/500</span>
            {errors.description ? (
              <span className="text-destructive">{errors.description.message}</span>
            ) : null}
          </div>
        </div>

        <div className="space-y-2">
          <Label htmlFor="photo">Photo</Label>
          <Input
            id="photo"
            type="file"
            accept="image/jpeg,image/png,image/webp"
            onChange={(e) => {
              void handleFileChange(e)
            }}
            disabled={uploading}
          />
          {uploading ? <p className="text-xs text-muted-foreground">Upload en cours...</p> : null}
          {imageUrl ? (
            <p className="text-xs text-green-600">Photo uploadée avec succès.</p>
          ) : null}
        </div>

        <div className="flex items-center gap-3 pt-2">
          <Button type="submit" disabled={isPending || uploading}>
            {isPending ? 'Enregistrement...' : 'Enregistrer'}
          </Button>
          <Link
            href="/communaute/annonces"
            className="text-muted-foreground hover:text-foreground text-sm transition-colors"
          >
            Annuler
          </Link>
        </div>
      </form>
    </div>
  )
}
