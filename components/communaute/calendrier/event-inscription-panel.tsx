'use client'

import { useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { inscrireEvenement } from '@/app/actions/inscrire-evenement'
import { annulerInscription } from '@/app/actions/annuler-inscription'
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
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { toast } from 'sonner'
import Link from 'next/link'
import { trackEvent, PlausibleGoal } from '@/lib/analytics/plausible'

interface Props {
  evenementId: string | number
  inscriptionActive: boolean
  places: number | null
  placesRestantes: number | null
  userInscription: { id: string | number; adultes: number; enfants: number } | null
  isAuthenticated: boolean
  isVerified: boolean
}

export function EventInscriptionPanel({
  evenementId,
  inscriptionActive,
  places,
  placesRestantes,
  userInscription,
  isAuthenticated,
  isVerified,
}: Props) {
  const router = useRouter()
  const [isPending, startTransition] = useTransition()
  const [adultes, setAdultes] = useState('1')
  const [enfants, setEnfants] = useState('0')

  if (!inscriptionActive) return null

  if (!isAuthenticated) {
    return (
      <Card className="mt-8 border-dashed">
        <CardContent className="pt-6">
          <p className="text-muted-foreground mb-4 text-sm">
            Vous devez être connecté pour vous inscrire à cet événement.
          </p>
          <Button asChild className="w-full">
            <Link href="/connexion">Se connecter pour s&apos;inscrire</Link>
          </Button>
        </CardContent>
      </Card>
    )
  }

  if (!isVerified) {
    return (
      <Card className="mt-8 border-dashed">
        <CardContent className="pt-6">
          <p className="text-muted-foreground text-sm">
            Votre compte doit être vérifié pour pouvoir vous inscrire aux événements.
          </p>
        </CardContent>
      </Card>
    )
  }

  const handleInscription = () => {
    startTransition(async () => {
      const result = await inscrireEvenement({
        evenementId,
        adultes: Number(adultes),
        enfants: Number(enfants),
      })
      if (result.success) {
        toast.success('Votre inscription a bien été enregistrée.')
        trackEvent(PlausibleGoal.InscriptionEvenement, {
          evenementId: String(evenementId),
          adultes: Number(adultes),
          enfants: Number(enfants),
        })
        router.refresh()
      } else {
        toast.error(result.error || "Une erreur est survenue lors de l'inscription.")
      }
    })
  }

  const handleAnnulation = () => {
    if (!userInscription) return
    startTransition(async () => {
      const result = await annulerInscription({ inscriptionId: userInscription.id })
      if (result.success) {
        toast.success('Votre inscription a été annulée.')
        trackEvent('Event Inscription Cancelled', {
          evenementId: String(evenementId),
        })
        router.refresh()
      } else {
        toast.error(result.error || "Une erreur est survenue lors de l'annulation.")
      }
    })
  }

  const getPlacesLabel = () => {
    if (places === null) return 'Places non limitées'
    if (placesRestantes !== null) {
      if (placesRestantes === 0) return 'Plus de places disponibles'
      return `${String(placesRestantes)} place${placesRestantes > 1 ? 's' : ''} restante${placesRestantes > 1 ? 's' : ''}`
    }
    return 'Places limitées'
  }

  if (userInscription) {
    return (
      <Card className="mt-8">
        <CardHeader>
          <CardTitle className="text-primary text-lg">Vous êtes inscrit(e)</CardTitle>
          <CardDescription>
            {String(userInscription.adultes)} adulte{userInscription.adultes > 1 ? 's' : ''}
            {userInscription.enfants > 0
              ? `, ${String(userInscription.enfants)} enfant${userInscription.enfants > 1 ? 's' : ''}`
              : ''}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <AlertDialog>
            <AlertDialogTrigger asChild>
              <Button variant="outline" className="text-destructive hover:bg-destructive/10 w-full">
                Annuler mon inscription
              </Button>
            </AlertDialogTrigger>
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>Annuler votre inscription ?</AlertDialogTitle>
                <AlertDialogDescription>
                  Cette action libérera vos places pour d&apos;autres paroissiens. Vous pourrez vous
                  réinscrire ultérieurement s&apos;il reste des places.
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel>Retour</AlertDialogCancel>
                <AlertDialogAction
                  onClick={handleAnnulation}
                  disabled={isPending}
                  className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                >
                  {isPending ? 'Annulation...' : "Confirmer l'annulation"}
                </AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        </CardContent>
      </Card>
    )
  }

  const isComplet = placesRestantes === 0

  return (
    <Card className="mt-8">
      <CardHeader>
        <CardTitle className="text-lg">S&apos;inscrire</CardTitle>
        <CardDescription>{getPlacesLabel()}</CardDescription>
      </CardHeader>
      <CardContent>
        {isComplet ? (
          <Button disabled className="w-full">
            Complet
          </Button>
        ) : (
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="adultes">Adultes</Label>
                <Select value={adultes} onValueChange={setAdultes}>
                  <SelectTrigger id="adultes">
                    <SelectValue placeholder="Nb adultes" />
                  </SelectTrigger>
                  <SelectContent>
                    {Array.from({ length: 20 }, (_, i) => i + 1).map((n) => (
                      <SelectItem key={n} value={n.toString()}>
                        {n}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label htmlFor="enfants">Enfants</Label>
                <Select value={enfants} onValueChange={setEnfants}>
                  <SelectTrigger id="enfants">
                    <SelectValue placeholder="Nb enfants" />
                  </SelectTrigger>
                  <SelectContent>
                    {Array.from({ length: 21 }, (_, i) => i).map((n) => (
                      <SelectItem key={n} value={n.toString()}>
                        {n}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
            <Button className="w-full" onClick={handleInscription} disabled={isPending}>
              {isPending ? 'Inscription en cours...' : "Confirmer l'inscription"}
            </Button>
          </div>
        )}
      </CardContent>
    </Card>
  )
}
