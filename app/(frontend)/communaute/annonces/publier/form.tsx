'use client'

import { useState, useTransition, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { toast } from 'sonner'
import Link from 'next/link'

import { publierPetiteAnnonce } from '../../../../../app/actions/publier-petite-annonce'
import { trackEvent } from '../../../../../lib/analytics/plausible'
import { Button } from '../../../../../components/ui/button'
import { Input } from '../../../../../components/ui/input'
import { Label } from '../../../../../components/ui/label'
import { Textarea } from '../../../../../components/ui/textarea'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '../../../../../components/ui/select'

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

  const maxDate = new Date()
  maxDate.setDate(maxDate.getDate() + 30)
  const maxDateStr = maxDate.toISOString().slice(0, 16)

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
        Publier une annonce
      </h1>
      <p className="text-muted-foreground mt-1 text-sm">
        Partagez un besoin, un service ou un objet entre paroissiens.
      </p>

      <form
        onSubmit={(e) => {
          void handleSubmit(onSubmit)(e)
        }}
        className="mt-8 space-y-6"
      >
        <div className="space-y-2">
          <Label htmlFor="titre">Titre</Label>
          <Input id="titre" placeholder="Titre de votre annonce" {...register('titre')} />
          {errors.titre ? <p className="text-destructive text-sm">{errors.titre.message}</p> : null}
        </div>

        <div className="space-y-2">
          <Label htmlFor="categorie">Catégorie</Label>
          <Select
            onValueChange={(val) => {
              setValue('categorie', val)
            }}
          >
            <SelectTrigger id="categorie">
              <SelectValue placeholder="Choisir une catégorie" />
            </SelectTrigger>
            <SelectContent>
              {CATEGORIES.map((cat) => (
                <SelectItem key={cat.value} value={cat.value}>
                  {cat.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          {errors.categorie ? (
            <p className="text-destructive text-sm">{errors.categorie.message}</p>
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
          <div className="text-muted-foreground flex justify-between text-xs">
            <span>{descriptionValue.length}/500</span>
            {errors.description ? (
              <span className="text-destructive">{errors.description.message}</span>
            ) : null}
          </div>
        </div>

        <div className="space-y-2">
          <Label htmlFor="prix">Prix (€)</Label>
          <Input
            id="prix"
            type="number"
            min={0}
            placeholder="Laissez vide si non applicable"
            {...register('prix')}
          />
          <p className="text-muted-foreground text-xs">
            0 pour gratuit, laissez vide si le prix n&apos;est pas indiqué.
          </p>
          {errors.prix ? <p className="text-destructive text-sm">{errors.prix.message}</p> : null}
        </div>

        <div className="space-y-2">
          <Label htmlFor="paroisse">Paroisse</Label>
          <Select
            onValueChange={(val) => {
              setValue('paroisse', val)
            }}
          >
            <SelectTrigger id="paroisse">
              <SelectValue placeholder="Choisir votre paroisse" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="bethleem">Bethléem</SelectItem>
              <SelectItem value="notre-dame-des-enfants">Notre-Dame des Enfants</SelectItem>
              <SelectItem value="caissargues">Caissargues</SelectItem>
              <SelectItem value="saint-pierre">Saint-Pierre</SelectItem>
              <SelectItem value="saint-cesaire">Saint-Césaire</SelectItem>
            </SelectContent>
          </Select>
          {errors.paroisse ? (
            <p className="text-destructive text-sm">{errors.paroisse.message}</p>
          ) : null}
        </div>

        <div className="space-y-2">
          <Label htmlFor="dateExpiration">Date d&apos;expiration</Label>
          <Input
            id="dateExpiration"
            type="datetime-local"
            max={maxDateStr}
            {...register('dateExpiration')}
          />
          <p className="text-muted-foreground text-xs">
            Maximum 30 jours à partir d&apos;aujourd&apos;hui.
          </p>
          {errors.dateExpiration ? (
            <p className="text-destructive text-sm">{errors.dateExpiration.message}</p>
          ) : null}
        </div>

        <div className="space-y-2">
          <Label htmlFor="photo">Photo (optionnel)</Label>
          <Input
            id="photo"
            type="file"
            accept="image/jpeg,image/png,image/webp"
            onChange={(e) => {
              void handleFileChange(e)
            }}
            disabled={uploading}
          />
          {uploading ? <p className="text-muted-foreground text-xs">Upload en cours...</p> : null}
          {imageUrl ? <p className="text-xs text-green-600">Photo uploadée avec succès.</p> : null}
        </div>

        <div className="flex items-center gap-3 pt-2">
          <Button type="submit" disabled={isPending || uploading}>
            {isPending ? 'Publication...' : 'Publier'}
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
