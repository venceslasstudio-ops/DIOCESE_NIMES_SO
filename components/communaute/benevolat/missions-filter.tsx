'use client'

import { useRouter, useSearchParams } from 'next/navigation'
import { useTransition } from 'react'

import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'

const CATEGORIE_OPTIONS = [
  { value: 'all', label: 'Toutes les catégories' },
  { value: 'eucharistie-malades', label: 'Eucharistie malades' },
  { value: 'nettoyage', label: 'Nettoyage' },
  { value: 'accueil', label: 'Accueil' },
  { value: 'animation-liturgique', label: 'Animation liturgique' },
  { value: 'jardinage', label: 'Jardinage' },
  { value: 'aide-administrative', label: 'Aide administrative' },
  { value: 'transport', label: 'Transport' },
  { value: 'animation-enfants', label: 'Animation enfants' },
  { value: 'kermesse', label: 'Kermesse' },
  { value: 'informatique', label: 'Informatique' },
  { value: 'autre', label: 'Autre' },
]

const STATUT_OPTIONS = [
  { value: 'toutes', label: 'Toutes' },
  { value: 'ouverte', label: 'Ouvertes' },
  { value: 'urgente', label: 'Urgentes' },
]

interface Props {
  paroisses: { slug: string; nom: string }[]
}

export function MissionsFilter({ paroisses }: Props) {
  const router = useRouter()
  const searchParams = useSearchParams()
  const [, startTransition] = useTransition()

  const currentParoisse = searchParams.get('paroisse') ?? 'all'
  const currentStatut = searchParams.get('statut') ?? 'toutes'
  const currentCategorie = searchParams.get('categorie') ?? 'all'

  function updateParam(key: string, value: string) {
    const params = new URLSearchParams(searchParams.toString())
    if (value === 'all' || value === 'toutes') {
      params.delete(key)
    } else {
      params.set(key, value)
    }
    startTransition(() => {
      router.replace(`/communaute/benevolat?${params.toString()}`)
    })
  }

  return (
    <div className="mb-6 flex flex-wrap gap-3">
      <Select
        value={currentParoisse}
        onValueChange={(v) => {
          updateParam('paroisse', v)
        }}
      >
        <SelectTrigger className="w-[200px]">
          <SelectValue placeholder="Paroisse" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="all">Toutes les paroisses</SelectItem>
          {paroisses.map((p) => (
            <SelectItem key={p.slug} value={p.slug}>
              {p.nom}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>

      <Select
        value={currentStatut}
        onValueChange={(v) => {
          updateParam('statut', v)
        }}
      >
        <SelectTrigger className="w-[160px]">
          <SelectValue placeholder="Statut" />
        </SelectTrigger>
        <SelectContent>
          {STATUT_OPTIONS.map((o) => (
            <SelectItem key={o.value} value={o.value}>
              {o.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>

      <Select
        value={currentCategorie}
        onValueChange={(v) => {
          updateParam('categorie', v)
        }}
      >
        <SelectTrigger className="w-[200px]">
          <SelectValue placeholder="Catégorie" />
        </SelectTrigger>
        <SelectContent>
          {CATEGORIE_OPTIONS.map((o) => (
            <SelectItem key={o.value} value={o.value}>
              {o.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  )
}
