'use client'

import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'

import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Checkbox } from '@/components/ui/checkbox'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'

const PAROISSES = [
  { slug: 'bethleem', nom: 'Bethléem' },
  { slug: 'notre-dame-des-enfants', nom: 'Notre-Dame des Enfants' },
  { slug: 'caissargues', nom: 'Caissargues' },
  { slug: 'saint-pierre', nom: 'Saint-Pierre' },
  { slug: 'saint-cesaire', nom: 'Saint-Césaire' },
] as const

const schema = z.object({
  email: z.email('Email invalide.'),
  prenom: z.string().max(60).optional(),
  paroisseSlug: z.string().optional(),
  consentChecked: z.literal(true, { message: 'Le consentement est obligatoire.' }),
  website_url: z.string().optional(),
})

type FormValues = z.infer<typeof schema>

type SubmitResult = { ok: true; action: string } | { ok: false; error: string }

interface NewsletterFormProps {
  source?: 'page newsletter' | 'footer signup' | 'iOS install prompt'
}

export function NewsletterForm({ source = 'page newsletter' }: NewsletterFormProps) {
  const [result, setResult] = useState<SubmitResult | null>(null)
  const [loading, setLoading] = useState(false)

  const {
    register,
    handleSubmit,
    setValue,
    formState: { errors },
  } = useForm<FormValues>({ resolver: zodResolver(schema) })

  async function onSubmit(data: FormValues) {
    setLoading(true)
    setResult(null)
    try {
      const res = await fetch('/api/newsletter/subscribe', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...data, source }),
      })
      const json: { ok?: boolean; action?: string; error?: string } = await res.json()
      if (res.ok && json.ok) {
        setResult({ ok: true, action: json.action ?? 'created' })
      } else {
        setResult({ ok: false, error: json.error ?? 'Une erreur est survenue.' })
      }
    } catch {
      setResult({ ok: false, error: 'Impossible de contacter le serveur.' })
    } finally {
      setLoading(false)
    }
  }

  if (result?.ok) {
    if (result.action === 'already_subscribed') {
      return (
        <div
          role="status"
          aria-live="polite"
          className="rounded-xl border border-green-200 bg-green-50 p-5 text-center dark:bg-green-950/20"
        >
          <p className="text-lg font-semibold text-green-800 dark:text-green-300">
            ✨ Tu es déjà inscrit !
          </p>
          <p className="mt-1 text-sm text-green-700 dark:text-green-400">
            Tu reçois déjà notre newsletter. Merci !
          </p>
        </div>
      )
    }

    return (
      <div
        role="status"
        aria-live="polite"
        className="rounded-xl border border-violet-200 bg-violet-50 p-5 text-center dark:bg-violet-950/20"
      >
        <p className="mb-2 text-2xl">✉️</p>
        <p className="text-lg font-semibold text-violet-900 dark:text-violet-200">
          Vérifie ta boîte mail !
        </p>
        <p className="mt-1 text-sm text-violet-700 dark:text-violet-400">
          Un email de confirmation vient d&apos;être envoyé. Clique sur le lien pour finaliser ton
          inscription.
        </p>
        <button
          type="button"
          onClick={() => {
            setResult(null)
          }}
          className="mt-3 text-xs text-violet-600 underline dark:text-violet-400"
        >
          Renvoyer un email
        </button>
      </div>
    )
  }

  return (
    <form
      onSubmit={(e) => {
        void handleSubmit(onSubmit)(e)
      }}
      noValidate
      aria-label="Formulaire d'inscription newsletter"
    >
      {/* Honeypot — caché des humains */}
      <div aria-hidden="true" style={{ display: 'none' }}>
        <input type="text" tabIndex={-1} autoComplete="off" {...register('website_url')} />
      </div>

      <div className="space-y-4">
        <div>
          <Label htmlFor="nl-email">
            Email{' '}
            <span aria-hidden="true" className="text-red-500">
              *
            </span>
          </Label>
          <Input
            id="nl-email"
            type="email"
            autoComplete="email"
            aria-required="true"
            aria-describedby={errors.email ? 'nl-email-error' : undefined}
            className="mt-1"
            {...register('email')}
          />
          {errors.email ? (
            <p
              id="nl-email-error"
              role="alert"
              className="mt-1 text-sm text-red-600 dark:text-red-400"
            >
              {errors.email.message}
            </p>
          ) : null}
        </div>

        <div>
          <Label htmlFor="nl-prenom">Prénom (optionnel)</Label>
          <Input
            id="nl-prenom"
            type="text"
            autoComplete="given-name"
            className="mt-1"
            {...register('prenom')}
          />
        </div>

        <div>
          <Label htmlFor="nl-paroisse">Paroisse principale (optionnel)</Label>
          <Select
            onValueChange={(val) => {
              setValue('paroisseSlug', val === 'none' ? undefined : val)
            }}
          >
            <SelectTrigger id="nl-paroisse" className="mt-1">
              <SelectValue placeholder="Aucune préférence" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="none">Aucune préférence</SelectItem>
              {PAROISSES.map((p) => (
                <SelectItem key={p.slug} value={p.slug}>
                  {p.nom}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="flex items-start gap-3">
          <Checkbox
            id="nl-consent"
            aria-required="true"
            aria-describedby={errors.consentChecked ? 'nl-consent-error' : undefined}
            onCheckedChange={(checked) => {
              if (checked === true) setValue('consentChecked', true)
            }}
          />
          <div>
            <Label htmlFor="nl-consent" className="cursor-pointer leading-snug">
              J&apos;accepte de recevoir la newsletter de la Paroisse Nîmes Sud-Ouest. Je peux me
              désabonner à tout moment.{' '}
              <a
                href="/mentions-legales#rgpd"
                className="text-violet-600 underline dark:text-violet-400"
              >
                En savoir plus
              </a>
            </Label>
            {errors.consentChecked ? (
              <p
                id="nl-consent-error"
                role="alert"
                className="mt-1 text-sm text-red-600 dark:text-red-400"
              >
                {errors.consentChecked.message}
              </p>
            ) : null}
          </div>
        </div>

        {result?.ok === false ? (
          <p role="alert" className="text-sm text-red-600 dark:text-red-400">
            {result.error}
          </p>
        ) : null}

        <Button
          type="submit"
          disabled={loading}
          className="w-full"
          aria-label={loading ? 'Envoi en cours…' : "S'inscrire à la newsletter"}
        >
          {loading ? 'Envoi en cours…' : "S'inscrire gratuitement"}
        </Button>
      </div>
    </form>
  )
}
