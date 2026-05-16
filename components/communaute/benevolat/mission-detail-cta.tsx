'use client'

import { useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { CheckCircle, Loader2 } from 'lucide-react'

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog'
import { HandHeart } from '@/components/design-system/primitives'

import { prendreMission } from '@/app/actions/prendre-mission'
import { retirerMission } from '@/app/actions/retirer-mission'

interface Props {
  missionId: number
  statut: string
  urgence: string
  isUserVolunteer: boolean
  userRole?: string | null
  categoriemission?: string | null
  paroisseSlug?: string | null
  nbEngages?: number | null
  nbVolontairesMax?: number | null
}

export function MissionDetailCta({
  missionId,
  statut,
  isUserVolunteer,
  nbEngages,
  nbVolontairesMax,
}: Props) {
  const router = useRouter()
  const [isPending, startTransition] = useTransition()
  const [error, setError] = useState<string | null>(null)

  if (statut === 'annulee' || statut === 'terminee') return null

  const isComplet =
    nbVolontairesMax !== null &&
    nbVolontairesMax !== undefined &&
    (nbEngages ?? 0) >= nbVolontairesMax

  if ((statut === 'pourvue' || isComplet) && !isUserVolunteer) {
    return (
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          width: '100%',
          padding: '12px 20px',
          borderRadius: 9999,
          border: '1px solid var(--c-border-strong)',
          background: 'var(--c-neutral-100)',
          color: 'var(--c-text-muted)',
          fontSize: 14,
          fontWeight: 600,
          lineHeight: 1,
        }}
      >
        {isComplet ? 'Mission complète' : 'Mission pourvue'}
      </div>
    )
  }

  if (isUserVolunteer) {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 8,
            fontSize: 14,
            fontWeight: 600,
            color: 'var(--c-secondary)',
          }}
        >
          <CheckCircle size={16} />
          Je suis volontaire
        </div>
        <AlertDialog>
          <AlertDialogTrigger asChild>
            <button
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 8,
                width: '100%',
                padding: '10px 20px',
                borderRadius: 9999,
                border: '1px solid var(--c-border-strong)',
                background: 'var(--c-surface)',
                color: 'var(--c-text-muted)',
                fontSize: 13,
                fontWeight: 600,
                cursor: 'pointer',
                fontFamily: 'inherit',
                lineHeight: 1,
              }}
            >
              Me retirer de la mission
            </button>
          </AlertDialogTrigger>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Confirmer le retrait</AlertDialogTitle>
              <AlertDialogDescription>
                Êtes-vous sûr de vouloir vous retirer de cette mission ?
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Annuler</AlertDialogCancel>
              <AlertDialogAction
                onClick={() => {
                  startTransition(async () => {
                    const result = await retirerMission({ missionId })
                    if (result.success) {
                      router.refresh()
                    } else {
                      setError(result.error)
                    }
                  })
                }}
              >
                Confirmer
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
        {error ? (
          <span style={{ fontSize: 12, color: 'var(--c-rouge)', textAlign: 'center' }}>
            {error}
          </span>
        ) : null}
      </div>
    )
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
      <button
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 8,
          width: '100%',
          padding: '12px 20px',
          borderRadius: 9999,
          border: 'none',
          background: 'var(--c-secondary)',
          color: 'var(--c-neutral-50)',
          fontSize: 14,
          fontWeight: 600,
          cursor: isPending ? 'wait' : 'pointer',
          fontFamily: 'inherit',
          lineHeight: 1,
          opacity: isPending ? 0.75 : 1,
        }}
        disabled={isPending}
        onClick={() => {
          startTransition(async () => {
            const result = await prendreMission({ missionId })
            if (result.success) {
              router.refresh()
            } else {
              setError(result.error)
            }
          })
        }}
      >
        {isPending ? <Loader2 size={16} className="animate-spin" /> : <HandHeart size={16} />}
        Je veux aider
      </button>
      {error ? (
        <span style={{ fontSize: 12, color: 'var(--c-rouge)', textAlign: 'center' }}>{error}</span>
      ) : null}
    </div>
  )
}
