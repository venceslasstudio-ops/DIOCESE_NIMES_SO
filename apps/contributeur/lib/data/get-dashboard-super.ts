import 'server-only'
import { unstable_cache } from 'next/cache'
import { createServerClient } from '@/lib/supabase/server'
import type { ParishSlug } from '@/lib/constants/parishes'
import { getAllParoisses } from './get-paroisses'
import { getAnnoncesCounts } from './get-annonces'
import { getIntentionsCount } from './get-intentions'
import { getModerationCounts } from './get-moderation'

export type SuperDashboard = {
  kpis: {
    connectes: number
    intentions: number
    annonces: number
    signalementsOuverts: number
  }
  engagement: { dayLabels: string[]; sessions: number[]; peak: number }
  byParoisse: {
    slug: ParishSlug
    nom: string
    couleur: string
    sessions: number
    pct: number
  }[]
  systeme: { label: string; value: string; status: 'ok' | 'warn' | 'down' }[]
}

const DAY_LABELS_FR = ['L', 'M', 'M', 'J', 'V', 'S', 'D']

export async function getSuperDashboard(): Promise<SuperDashboard> {
  return unstable_cache(
    async () => {
      const supabase = await createServerClient()

      const [annoncesCounts, intentionsCount, modCounts, paroisses, usersCountRes] =
        await Promise.all([
          getAnnoncesCounts({ role: 'super' }),
          getIntentionsCount(),
          getModerationCounts(),
          getAllParoisses(),
          supabase
            .from('utilisateurs')
            .select('id', { count: 'exact', head: true })
            .eq('archived', false),
        ])

      const connectes = usersCountRes.count ?? 0

      // Engagement : si table `analytics_events` absente, on dérive un placeholder à partir
      // du nombre d'annonces publiées par jour de la semaine en cours.
      const now = new Date()
      const dayOfWeek = (now.getDay() + 6) % 7 // L=0
      const monday = new Date(now)
      monday.setDate(now.getDate() - dayOfWeek)
      monday.setHours(0, 0, 0, 0)
      const sessions: number[] = Array.from({ length: 7 }, () => 0)
      try {
        const { data: weekRows } = await supabase
          .from('annonces')
          .select('updated_at')
          .gte('updated_at', monday.toISOString())
        ;((weekRows ?? []) as { updated_at: string }[]).forEach((r) => {
          const d = new Date(r.updated_at)
          const dow = (d.getDay() + 6) % 7
          sessions[dow] += 1
        })
      } catch {
        // ignore
      }
      const peak = Math.max(...sessions, 1)

      // Compteurs par paroisse — basé sur les annonces publiées
      const byParoisse = await Promise.all(
        paroisses.map(async (p) => {
          const { count } = await supabase
            .from('annonces')
            .select('id', { count: 'exact', head: true })
            .eq('paroisse_id', p.id)
          return {
            slug: p.slug,
            nom: p.nom,
            couleur: p.couleur,
            sessions: count ?? 0,
          }
        }),
      )
      const maxParoisse = Math.max(...byParoisse.map((p) => p.sessions), 1)

      return {
        kpis: {
          connectes,
          intentions: intentionsCount.total,
          annonces: annoncesCounts.total,
          signalementsOuverts: modCounts.enAttente + modCounts.enTraitement,
        },
        engagement: {
          dayLabels: DAY_LABELS_FR,
          sessions,
          peak,
        },
        byParoisse: byParoisse
          .sort((a, b) => b.sessions - a.sessions)
          .map((p) => ({ ...p, pct: Math.round((p.sessions / maxParoisse) * 100) })),
        systeme: [
          { label: 'Sync WordPress diocèse', value: 'En attente', status: 'warn' as const },
          { label: 'Resend (emails)', value: 'OK', status: 'ok' as const },
          { label: 'Meilisearch', value: 'OK', status: 'ok' as const },
          { label: 'Backup quotidien', value: 'Auto Supabase', status: 'ok' as const },
        ],
      }
    },
    ['contrib-dashboard-super'],
    {
      revalidate: 60,
      tags: ['dashboard', 'super', 'annonces', 'moderation', 'intentions'],
    },
  )()
}
