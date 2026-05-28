import type { Metadata } from 'next'

import { Wordmark } from '@/components/design-system/primitives'
import { getAllParoisses } from '@/lib/data/get-paroisses'
import { createAnonClient } from '@/lib/supabase/server'
import { getCurrentUser } from '@/lib/auth/get-current-user'

import { IntentionForm } from './intention-form'

export const dynamic = 'force-dynamic'

export const metadata: Metadata = {
  title: 'Confier une intention de prière — Nîmes Sud-Ouest',
  description:
    "Confiez une intention de prière à l'équipe paroissiale. Elle sera priée à la prochaine messe.",
}

/**
 * Récupère le nombre d'intentions approuvées des 7 derniers jours
 * + 3 prévisualisations anonymisées (premiers mots).
 */
async function getRecentApprovedIntentions(): Promise<{
  weekCount: number
  previews: Array<{ id: number; preview: string; createdAt: string }>
}> {
  try {
    const supabase = createAnonClient()
    const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString()

    const [{ count }, { data }] = await Promise.all([
      supabase
        .from('intentions_priere')
        .select('id', { count: 'exact', head: true })
        .eq('statut', 'approved')
        .gte('created_at', sevenDaysAgo),
      supabase
        .from('intentions_priere')
        .select('id, texte, created_at')
        .eq('statut', 'approved')
        .order('created_at', { ascending: false })
        .limit(3),
    ])

    const previews = ((data ?? []) as Array<{ id: number; texte: string; created_at: string }>).map(
      (r) => {
        // Strip le préfixe [paroisse: …] et garde les 80 premiers caractères
        const stripped = r.texte.replace(/^\[paroisse:[^\]]+\]\s*/, '')
        const words = stripped.split(/\s+/).slice(0, 12).join(' ')
        return {
          id: r.id,
          preview: words.length < stripped.length ? `${words}…` : words,
          createdAt: r.created_at,
        }
      },
    )

    return {
      weekCount: typeof count === 'number' ? count : 0,
      previews,
    }
  } catch (err) {
    // eslint-disable-next-line no-console
    console.warn('[paroissien/intentions/page] récupération récentes échouée', err)
    return { weekCount: 0, previews: [] }
  }
}

function formatRelativeDate(iso: string): string {
  const d = new Date(iso)
  return d.toLocaleDateString('fr-FR', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
  })
}

export default async function IntentionsPage() {
  const [paroisses, user, recent] = await Promise.all([
    getAllParoisses(),
    getCurrentUser(),
    getRecentApprovedIntentions(),
  ])

  return (
    <div className="par-page">
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: 10,
          padding: '8px 0 4px',
        }}
      >
        <Wordmark />
        <span style={{ marginLeft: 'auto' }} className="micro">
          Intentions
        </span>
      </div>

      <h1 className="par-section-title">Confier une intention</h1>
      <p
        style={{
          padding: '0 0 16px',
          fontSize: 14,
          color: 'var(--c-text-muted)',
          lineHeight: 1.55,
        }}
      >
        Votre intention sera lue dans le silence et portée à l&apos;autel par le prêtre lors de la
        prochaine messe.
      </p>

      <div
        style={{
          padding: 18,
          background: 'var(--c-surface)',
          border: '1px solid var(--c-border)',
          borderRadius: 'var(--r-4)',
        }}
      >
        <IntentionForm
          paroisses={paroisses.map((p) => ({ slug: p.slug, nom: p.nom }))}
          defaultParoisseSlug={paroisses[0]?.slug ?? null}
          userLoggedIn={!!user}
          userName={user?.name ?? null}
        />
      </div>

      <h2 className="par-section-title" style={{ fontSize: 18, marginTop: 24 }}>
        Cette semaine
      </h2>
      <div
        style={{
          padding: 16,
          background: 'var(--c-neutral-50)',
          border: '1px solid var(--c-border)',
          borderRadius: 'var(--r-4)',
        }}
      >
        <div
          style={{
            fontFamily: 'var(--ff-display)',
            fontSize: 24,
            fontWeight: 600,
            color: 'var(--c-secondary)',
            lineHeight: 1,
            marginBottom: 4,
          }}
        >
          {recent.weekCount}
        </div>
        <div style={{ fontSize: 13, color: 'var(--c-text-muted)' }}>
          intention{recent.weekCount > 1 ? 's' : ''} confiée{recent.weekCount > 1 ? 's' : ''} ces 7
          derniers jours
        </div>

        {recent.previews.length > 0 ? (
          <div
            style={{
              marginTop: 14,
              display: 'flex',
              flexDirection: 'column',
              gap: 8,
            }}
          >
            {recent.previews.map((p) => (
              <div
                key={p.id}
                style={{
                  padding: 10,
                  background: 'var(--c-surface)',
                  border: '1px solid var(--c-border)',
                  borderRadius: 'var(--r-3)',
                  fontSize: 13,
                  color: 'var(--c-text-secondary)',
                  fontStyle: 'italic',
                  lineHeight: 1.5,
                }}
              >
                <div>« {p.preview} »</div>
                <div
                  style={{
                    fontSize: 11,
                    color: 'var(--c-text-faint)',
                    marginTop: 4,
                    textTransform: 'capitalize',
                    fontStyle: 'normal',
                  }}
                >
                  {formatRelativeDate(p.createdAt)}
                </div>
              </div>
            ))}
          </div>
        ) : null}
      </div>
    </div>
  )
}
