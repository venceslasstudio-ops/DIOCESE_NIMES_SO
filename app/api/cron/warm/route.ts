export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

import { NextResponse } from 'next/server'
import { getPayload } from 'payload'
import config from '@payload-config'

/**
 * Endpoint de « réchauffement » — atténue le cold-start serverless.
 *
 * Sur Vercel Hobby, une fonction inactive quelques minutes repart à froid
 * (~5 s : boot Node + init Payload + 1ʳᵉ connexion DB Supabase). Le worker
 * CF cron le ping régulièrement (toutes les 5 min) pour garder une instance
 * chaude + le pool DB ouvert, de sorte que le premier vrai visiteur tombe sur
 * une fonction déjà tiède. Travail volontairement minimal (1 count) : c'est
 * l'INIT du chemin lourd (getPayload + connexion DB) qu'on veut amortir.
 *
 * Public et idempotent (aucune mutation, aucune donnée renvoyée) : pas de
 * token requis pour qu'un moniteur d'uptime externe puisse aussi le pinger.
 */
async function warm(): Promise<NextResponse> {
  const started = Date.now()
  try {
    const payload = await getPayload({ config })
    // Requête triviale : établit/valide la connexion au pooler Supabase.
    await payload.count({ collection: 'paroisses', overrideAccess: true })
    return NextResponse.json(
      { ok: true, warmedMs: Date.now() - started },
      { headers: { 'Cache-Control': 'no-store' } },
    )
  } catch {
    // Même en cas d'échec DB, la fonction est désormais chaude : on répond 200
    // pour ne pas alarmer le moniteur (le warming a quand même eu lieu).
    return NextResponse.json(
      { ok: false, warmedMs: Date.now() - started },
      { headers: { 'Cache-Control': 'no-store' } },
    )
  }
}

export function GET(): Promise<NextResponse> {
  return warm()
}

export function POST(): Promise<NextResponse> {
  return warm()
}
