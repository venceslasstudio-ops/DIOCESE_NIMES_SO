'use client'

import { useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { CheckCircle, Loader2 } from 'lucide-react'

import { Button } from '@/components/ui/button'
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

export function MissionCta({
  missionId,
  statut,
  isUserVolunteer,
  userRole,
  nbEngages,
  nbVolontairesMax,
}: Props) {
  const router = useRouter()
  const [isPending, startTransition] = useTransition()
  const [error, setError] = useState<string | null>(null)

  const isConnected = userRole !== undefined && userRole !== null
  const isVerified = isConnected && userRole !== 'utilisateur'

  if (!isConnected) {
    return (
      <Button asChild className="min-h-11 px-5 font-semibold">
        <Link href="/connexion">S&apos;engager</Link>
      </Button>
    )
  }

  if (!isVerified) {
    return (
      <Button variant="outline" size="sm" disabled>
        Compte à vérifier pour participer
      </Button>
    )
  }

  if (statut === 'annulee' || statut === 'terminee') {
    return null
  }

  const isComplet =
    nbVolontairesMax !== null &&
    nbVolontairesMax !== undefined &&
    (nbEngages ?? 0) >= nbVolontairesMax

  if ((statut === 'pourvue' || isComplet) && !isUserVolunteer) {
    return (
      <Button variant="secondary" size="sm" disabled>
        {isComplet ? 'Mission complète' : 'Mission pourvue'}
      </Button>
    )
  }

  if (isUserVolunteer) {
    return (
      <div className="flex items-center gap-2">
        <span className="text-primary inline-flex items-center gap-1 text-sm font-medium">
          <CheckCircle size={14} />
          Je suis volontaire
        </span>
        <AlertDialog>
          <AlertDialogTrigger asChild>
            <Button
              variant="ghost"
              size="sm"
              className="text-muted-foreground hover:text-destructive"
            >
              Me retirer
            </Button>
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
        {error ? <span className="text-destructive text-xs">{error}</span> : null}
      </div>
    )
  }

  return (
    <Button
      className="min-h-11 px-5 font-semibold"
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
      {isPending ? <Loader2 className="mr-1 h-4 w-4 animate-spin" /> : null}
      Je veux aider
    </Button>
  )
}
