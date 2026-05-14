'use client'

import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { soumettreIntention } from '@/app/actions/soumettreIntention'
import { toast } from 'sonner'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Input } from '@/components/ui/input'
import { useTransition } from 'react'

const intentionSchema = z
  .object({
    texte: z
      .string()
      .min(5, "L'intention est requise (min 5 caractères)")
      .max(500, 'Maximum 500 caractères'),
    anonyme: z.boolean(),
    prenom: z.string().optional(),
  })
  .refine(
    (data) => {
      if (!data.anonyme && (!data.prenom || data.prenom.trim() === '')) {
        return false
      }
      return true
    },
    {
      message: 'Le prénom est requis',
      path: ['prenom'],
    },
  )

type IntentionFormData = z.infer<typeof intentionSchema>

export function IntentionForm() {
  const [isPending, startTransition] = useTransition()
  const {
    register,
    handleSubmit,
    watch,
    reset,
    setValue,
    formState: { errors },
  } = useForm<IntentionFormData>({
    resolver: zodResolver(intentionSchema),
    defaultValues: {
      texte: '',
      anonyme: true,
      prenom: '',
    },
  })

  const isAnonyme = watch('anonyme')

  const onSubmit = (data: IntentionFormData) => {
    startTransition(async () => {
      try {
        const result = await soumettreIntention(data)
        if (result.success) {
          toast.success('Votre intention a été confiée, elle sera publiée après relecture')
          reset()
        } else {
          toast.error(result.error ?? 'Une erreur est survenue')
        }
      } catch (_error) {
        toast.error("Impossible de soumettre l'intention")
      }
    })
  }

  return (
    <Card className="bg-surface/50 mb-8 border-none shadow-sm">
      <CardHeader>
        <CardTitle className="text-xl">Confier une intention</CardTitle>
        <CardDescription>
          Votre intention sera portée par la communauté lors de la prochaine messe.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form
          onSubmit={(e) => {
            void handleSubmit(onSubmit)(e)
          }}
          className="space-y-4"
          data-sensitive
        >
          <div className="space-y-2">
            <Label htmlFor="texte">Texte de votre intention</Label>
            <Textarea
              id="texte"
              placeholder="Seigneur, je te confie..."
              className="min-h-[100px] resize-none"
              {...register('texte')}
            />
            {errors.texte ? (
              <p className="text-destructive text-sm">{errors.texte.message}</p>
            ) : null}
          </div>

          <div className="flex items-center space-x-2">
            <Checkbox
              id="anonyme"
              checked={isAnonyme}
              onCheckedChange={(checked) => {
                setValue('anonyme', checked as boolean)
              }}
            />
            <Label htmlFor="anonyme" className="text-muted-foreground cursor-pointer font-normal">
              Rester anonyme
            </Label>
          </div>

          {isAnonyme ? null : (
            <div className="space-y-2">
              <Label htmlFor="prenom">Prénom</Label>
              <Input id="prenom" placeholder="Votre prénom" {...register('prenom')} />
              {errors.prenom ? (
                <p className="text-destructive text-sm">{errors.prenom.message}</p>
              ) : null}
            </div>
          )}

          <Button type="submit" disabled={isPending} className="w-full sm:w-auto">
            {isPending ? 'Envoi en cours...' : 'Confier cette intention'}
          </Button>
        </form>
      </CardContent>
    </Card>
  )
}
