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
import { useEffect, useRef, useState, useTransition } from 'react'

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
  // Confirmation inline persistante : le toast seul disparaissait trop vite
  // pour être lu (audit personas, Marie-Jeanne). L'état reste affiché tant
  // que l'utilisateur ne choisit pas de confier une autre intention.
  const [submitted, setSubmitted] = useState(false)
  const confirmationRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (submitted) confirmationRef.current?.focus()
  }, [submitted])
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
  const MAX_TEXTE = 500
  const texteLen = watch('texte').length
  const nearLimit = texteLen > MAX_TEXTE * 0.9

  const onSubmit = (data: IntentionFormData) => {
    startTransition(async () => {
      try {
        const result = await soumettreIntention(data)
        if (result.success) {
          toast.success('Votre intention a été confiée, elle sera publiée après relecture')
          reset()
          setSubmitted(true)
        } else {
          toast.error(result.error ?? 'Une erreur est survenue')
        }
      } catch (_error) {
        toast.error("Impossible de soumettre l'intention")
      }
    })
  }

  if (submitted) {
    return (
      <Card className="bg-surface/50 mb-8 border-none shadow-sm">
        <CardContent className="pt-6">
          <div
            ref={confirmationRef}
            role="status"
            tabIndex={-1}
            className="flex flex-col items-start gap-3 focus:outline-none"
            data-testid="intention-confirmation"
          >
            <div className="flex items-start gap-3">
              <span
                aria-hidden="true"
                className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full"
                style={{
                  background: 'color-mix(in srgb, var(--c-success, #1a5c36) 12%, #ffffff)',
                  color: 'var(--c-success, #1a5c36)',
                }}
              >
                <svg
                  width={18}
                  height={18}
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth={2.4}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="m4.5 12.5 5 5 10-11" />
                </svg>
              </span>
              <div>
                <p className="text-base font-semibold" style={{ color: 'var(--c-text)' }}>
                  Votre intention a bien été transmise.
                </p>
                <p className="mt-1 text-sm" style={{ color: 'var(--c-text-secondary)' }}>
                  Elle sera lue par l&apos;équipe avant publication, puis portée par la communauté
                  lors de la prochaine messe.
                </p>
              </div>
            </div>
            <Button
              type="button"
              variant="outline"
              className="min-h-11"
              onClick={() => {
                setSubmitted(false)
              }}
            >
              Confier une autre intention
            </Button>
          </div>
        </CardContent>
      </Card>
    )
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
              maxLength={MAX_TEXTE}
              {...register('texte')}
            />
            <div className="flex items-center justify-between gap-2">
              {errors.texte ? (
                <p className="text-destructive text-sm">{errors.texte.message}</p>
              ) : (
                <span />
              )}
              {/* Compteur de caractères live (A2/B4, audit) */}
              <span
                className="text-xs tabular-nums"
                aria-hidden="true"
                style={{ color: nearLimit ? 'var(--c-urgent-text)' : 'var(--c-text-faint)' }}
              >
                {texteLen} / {MAX_TEXTE}
              </span>
            </div>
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
