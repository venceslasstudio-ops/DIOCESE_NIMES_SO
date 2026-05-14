import type { Metadata } from 'next'
import { Suspense } from 'react'

import { getVeilleObsequesContact } from '../../../lib/veille-obseques/get-contact'
import {
  VEILLE_PAGE_TITLE,
  VEILLE_META_DESCRIPTION,
  VEILLE_H1,
  SECTION_INTRO,
  SECTION_ETAPES,
  SECTION_APPEL_MANQUE,
  SECTION_PREPARATION,
  SECTION_SOUTIEN,
  SECTION_PRIERE,
  BANDEAU_24_7,
} from '../../../lib/veille-obseques/content'
import { buildPageMetadata } from '../../../lib/seo/build-page-metadata'
import { getEnv } from '../../../lib/env'
import { UrgentContactForm } from '../../../components/veille-obseques/urgent-contact-form'
import { UrgentContactFeedback } from '../../../components/veille-obseques/urgent-contact-feedback'
import { StickyCallButton } from '../../../components/veille-obseques/sticky-call-button'
import { LocalBusinessSchema } from '../../../components/veille-obseques/local-business-schema'

export const metadata: Metadata = buildPageMetadata({
  title: VEILLE_PAGE_TITLE,
  description: VEILLE_META_DESCRIPTION,
  canonical: '/veille-obseques',
})

export const revalidate = 86400

function spellPhoneForAria(display: string): string {
  return display
    .replace(/0/g, 'zéro ')
    .replace(/1/g, 'un ')
    .replace(/2/g, 'deux ')
    .replace(/3/g, 'trois ')
    .replace(/4/g, 'quatre ')
    .replace(/5/g, 'cinq ')
    .replace(/6/g, 'six ')
    .replace(/7/g, 'sept ')
    .replace(/8/g, 'huit ')
    .replace(/9/g, 'neuf ')
    .trim()
}

export default async function VeilleObsequesPage() {
  const contact = await getVeilleObsequesContact()
  const env = getEnv()
  const siteUrl = env.NEXT_PUBLIC_SITE_URL

  const hrefTel = `tel:${contact.phoneE164}`
  const phoneSpelled = spellPhoneForAria(contact.phoneDisplay)

  return (
    <>
      <LocalBusinessSchema
        name="Veille obsèques — Paroisses Nîmes Sud-Ouest"
        description="Ligne d'écoute et accompagnement obsèques 24/7 par les prêtres des paroisses Nîmes Sud-Ouest."
        telephone={contact.phoneE164}
        url={`${siteUrl}/veille-obseques`}
      />

      <StickyCallButton phoneE164={contact.phoneE164} phoneDisplay={contact.phoneDisplay} />

      <main className="mx-auto max-w-2xl px-4 py-8 md:py-16">
        <header className="mb-8 md:mb-12">
          <h1 className="text-2xl leading-tight font-semibold text-balance text-stone-900 md:text-3xl">
            {VEILLE_H1}
          </h1>
          <p className="mt-3 text-sm font-medium text-stone-600 md:text-base">
            {BANDEAU_24_7.label}
          </p>
        </header>

        <section
          aria-labelledby="numero-urgence"
          className="mb-10 rounded-lg bg-amber-50 p-5 md:p-6"
        >
          <h2 id="numero-urgence" className="sr-only">
            Numéro d&apos;urgence
          </h2>
          <p className="text-sm text-stone-700 md:text-base">
            Un prêtre vous répond maintenant :
            <a
              href={hrefTel}
              aria-label={`Appeler la ligne d'urgence obsèques au ${phoneSpelled}, disponible vingt-quatre heures sur vingt-quatre`}
              data-plausible-event-name="obseques-tel-click"
              className="ml-2 inline-flex items-center gap-1.5 rounded-md bg-stone-900 px-3 py-1.5 text-sm font-semibold text-white hover:bg-stone-800 focus:outline-none focus-visible:ring-2 focus-visible:ring-stone-900 focus-visible:ring-offset-2"
            >
              {contact.phoneDisplay}
            </a>
          </p>
          <p className="mt-2 text-xs text-stone-500">Numéro accessible 24h/24, 7j/7</p>
        </section>

        <section aria-labelledby="intro-heading" className="mb-10">
          <h2 id="intro-heading" className="sr-only">
            Introduction
          </h2>
          {SECTION_INTRO.map((p, i) => (
            <p key={i} className="mb-4 leading-relaxed text-stone-700">
              {p}
            </p>
          ))}
        </section>

        <section aria-labelledby="etapes-heading" className="mb-10">
          <h2 id="etapes-heading" className="mb-4 text-lg font-semibold text-stone-900">
            Ce qui se passe quand vous appelez
          </h2>
          <ol className="list-decimal space-y-3 pl-5 text-stone-700">
            {SECTION_ETAPES.map((step, i) => (
              <li key={i}>{step}</li>
            ))}
          </ol>
        </section>

        <section
          aria-labelledby="appel-manque-heading"
          className="mb-10 rounded-lg bg-stone-50 p-5 md:p-6"
        >
          <h2 id="appel-manque-heading" className="mb-3 text-lg font-semibold text-stone-900">
            Vous ne parvenez pas à nous joindre ?
          </h2>
          <p className="mb-4 text-stone-700">{SECTION_APPEL_MANQUE.texte}</p>
          <p className="text-sm text-stone-600">{SECTION_APPEL_MANQUE.journee}</p>
        </section>

        <section aria-labelledby="formulaire-heading" className="mb-10" id="formulaire">
          <h2 id="formulaire-heading" className="sr-only">
            Formulaire de contact
          </h2>
          <UrgentContactForm />
          <div id="confirmation" className="mt-4">
            <Suspense>
              <UrgentContactFeedback />
            </Suspense>
          </div>
        </section>

        <section aria-labelledby="preparation-heading" className="mb-10">
          <h2 id="preparation-heading" className="mb-3 text-lg font-semibold text-stone-900">
            Préparer les obsèques
          </h2>
          <p className="mb-4 text-stone-700">{SECTION_PREPARATION.texte}</p>
          <a
            href={SECTION_PREPARATION.url}
            className="inline-flex items-center rounded-md bg-stone-100 px-4 py-2 text-sm font-medium text-stone-900 hover:bg-stone-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-stone-900 focus-visible:ring-offset-2"
          >
            {SECTION_PREPARATION.cta}
          </a>
        </section>

        <section aria-labelledby="soutien-heading" className="mb-10">
          <h2 id="soutien-heading" className="mb-3 text-lg font-semibold text-stone-900">
            Soutien après le deuil
          </h2>
          <p className="text-stone-700">{SECTION_SOUTIEN.texte}</p>
          <p className="mt-2 text-sm text-stone-600">{SECTION_SOUTIEN.fallback}</p>
        </section>

        <section
          aria-labelledby="priere-heading"
          className="mb-10 rounded-lg bg-stone-50 p-5 md:p-6"
        >
          <h2 id="priere-heading" className="mb-3 text-lg font-semibold text-stone-900">
            {SECTION_PRIERE.titre}
          </h2>
          <blockquote className="space-y-1 text-stone-700 italic">
            {SECTION_PRIERE.texte.map((line, i) => (
              <p key={i}>{line}</p>
            ))}
          </blockquote>
          <p className="mt-3 text-xs text-stone-500">{SECTION_PRIERE.attribution}</p>
        </section>
      </main>
    </>
  )
}
