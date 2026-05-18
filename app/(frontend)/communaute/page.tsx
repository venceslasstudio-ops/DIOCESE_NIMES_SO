import type { Metadata } from 'next'
import Link from 'next/link'

import { getPayload } from '@/lib/payload'
import { buildPageMetadata } from '@/lib/seo/build-page-metadata'
import { getCurrentUser } from '@/lib/auth/getCurrentUser'
import { createServerClient } from '@/lib/supabase/server'
import { ChevRight, HandHeart, I } from '@/components/design-system/primitives'

export const dynamic = 'force-dynamic'

// ---------------------------------------------------------------------------
// Metadata
// ---------------------------------------------------------------------------
export function generateMetadata(): Metadata {
  return buildPageMetadata({
    title: 'La communauté — Nîmes Sud-Ouest',
    description:
      "Calendrier, groupes, missions de bénévolat et échanges entre paroissiens de l'ensemble Nîmes Sud-Ouest.",
    canonical: '/communaute',
  })
}

// ---------------------------------------------------------------------------
// ISR — 5 minutes suffisent pour les counts et les events de la semaine
// ---------------------------------------------------------------------------
export const revalidate = 300

// ---------------------------------------------------------------------------
// Data helpers
// ---------------------------------------------------------------------------

interface ConversationCounts {
  total: number
  unread: number
}

async function getConversationCounts(userId: string): Promise<ConversationCounts> {
  try {
    const supabase = await createServerClient()

    // Total conversations where the user is participant
    const { count: total } = await supabase
      .from('conversations')
      .select('id', { count: 'exact', head: true })
      .or(`participant_a.eq.${userId},participant_b.eq.${userId}`)

    // Unread: messages in those conversations not read by this user
    const { count: unread } = await supabase
      .from('messages')
      .select('id', { count: 'exact', head: true })
      .neq('auteur_id', userId)
      .eq('lu_par_destinataire', false)

    return { total: total ?? 0, unread: unread ?? 0 }
  } catch {
    return { total: 0, unread: 0 }
  }
}

interface UpcomingEvent {
  id: number | string
  titre: string
  dateDebut: string
  lieu?: string | null
  paroisseName?: string | null
  paroisseColor?: string | null
}

async function getUpcomingEvents(): Promise<UpcomingEvent[]> {
  try {
    const payload = await getPayload()
    const now = new Date()
    const inSevenDays = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000)

    const { docs } = await payload.find({
      collection: 'evenements',
      where: {
        and: [
          { dateDebut: { greater_than_equal: now.toISOString() } },
          { dateDebut: { less_than_equal: inSevenDays.toISOString() } },
          { statut: { equals: 'published' } },
        ],
      },
      sort: 'dateDebut',
      limit: 2,
      depth: 1,
      overrideAccess: true,
    })

    return docs.map((doc) => {
      const firstParoisse =
        Array.isArray(doc.paroisses) && doc.paroisses.length > 0 ? doc.paroisses[0] : null
      const paroisseName =
        firstParoisse && typeof firstParoisse === 'object' && 'nomCourt' in firstParoisse
          ? ((firstParoisse as { nomCourt?: string; nom?: string }).nomCourt ??
            (firstParoisse as { nom?: string }).nom ??
            null)
          : null
      const paroisseColor =
        firstParoisse && typeof firstParoisse === 'object' && 'couleur' in firstParoisse
          ? ((firstParoisse as { couleur?: string }).couleur ?? null)
          : null

      return {
        id: doc.id,
        titre: doc.titre,
        dateDebut: doc.dateDebut,
        lieu: typeof doc.lieu === 'string' ? doc.lieu : null,
        paroisseName,
        paroisseColor,
      }
    })
  } catch {
    return []
  }
}

// ---------------------------------------------------------------------------
// Formatting helpers
// ---------------------------------------------------------------------------

const JOURS_COURTS = ['dim.', 'lun.', 'mar.', 'mer.', 'jeu.', 'ven.', 'sam.']

function formatEventDate(isoDate: string): { jour: string; day: number; heure: string } {
  const d = new Date(isoDate)
  const jour = JOURS_COURTS[d.getDay()] ?? ''
  const day = d.getDate()
  const heure = d
    .toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })
    .replace(':', 'h')
  return { jour, day, heure }
}

// ---------------------------------------------------------------------------
// Page
// ---------------------------------------------------------------------------

export default async function CommunautePage() {
  const payload = await getPayload()
  const user = await getCurrentUser()

  // Parallel data fetching
  const [groupesCount, missionsCount, conversationCounts, upcomingEvents] = await Promise.all([
    payload
      .count({ collection: 'groupes', overrideAccess: true })
      .then((r) => r.totalDocs)
      .catch(() => 0),
    payload
      .count({
        collection: 'missions',
        where: { statut: { equals: 'ouverte' } },
        overrideAccess: true,
      })
      .then((r) => r.totalDocs)
      .catch(() => 0),
    user ? getConversationCounts(String(user.id)) : Promise.resolve({ total: 0, unread: 0 }),
    getUpcomingEvents(),
  ])

  const destinationCards = [
    {
      href: '/communaute/calendrier',
      titre: 'Calendrier',
      description: 'Messes, événements, fêtes',
      bg: '#ECF4E5',
      fg: 'var(--c-secondary)',
      icon: 'calendar' as const,
      iconType: 'I' as const,
    },
    {
      href: '/communaute/groupes',
      titre: 'Groupes',
      description: `${groupesCount} groupe${groupesCount !== 1 ? 's' : ''} paroissiaux`,
      bg: 'var(--c-bleu-soft)',
      fg: 'var(--c-bleu)',
      icon: 'people' as const,
      iconType: 'I' as const,
    },
    {
      href: '/communaute/benevolat',
      titre: 'Bénévolat',
      description: `${missionsCount} mission${missionsCount !== 1 ? 's' : ''} ouvertes`,
      bg: 'var(--c-rose-soft)',
      fg: 'var(--c-rouge)',
      icon: 'handHeart' as const,
      iconType: 'HandHeart' as const,
    },
    {
      href: '/communaute/annonces',
      titre: 'Petites annonces',
      description: 'Entre paroissiens',
      bg: 'var(--c-or-soft)',
      fg: 'var(--c-or)',
      icon: 'chatBubble' as const,
      iconType: 'ChatBubble' as const,
    },
  ]

  return (
    <main id="main-content" style={{ paddingBottom: 90 }}>
      {/* ── En-tête ── */}
      <div style={{ padding: '12px 16px 4px' }}>
        <div
          style={{
            fontSize: 11,
            fontWeight: 600,
            letterSpacing: '0.08em',
            textTransform: 'uppercase',
            color: 'var(--c-text-muted)',
            marginBottom: 4,
          }}
        >
          Ensemble paroissial
        </div>
        <h1
          style={{
            fontFamily: 'var(--ff-display)',
            fontSize: 26,
            fontWeight: 600,
            lineHeight: 1.1,
            letterSpacing: '-0.02em',
            color: 'var(--c-text)',
            margin: 0,
          }}
        >
          La communauté
        </h1>
        <p style={{ fontSize: 13.5, color: 'var(--c-text-muted)', marginTop: 8, marginBottom: 0 }}>
          Calendrier, groupes, missions, échanges. Tout ce qui fait vivre nos paroisses.
        </p>
      </div>

      {/* ── Grille 4 destinations ── */}
      <div
        style={{
          padding: '14px 16px 0',
          display: 'grid',
          gridTemplateColumns: '1fr 1fr',
          gap: 10,
        }}
      >
        {destinationCards.map((card) => {
          const RawIcon =
            card.iconType === 'HandHeart'
              ? HandHeart
              : card.iconType === 'ChatBubble'
                ? I.chatBubble
                : I[card.icon]
          const IconEl = <RawIcon size={26} color={card.fg} />

          return (
            <Link
              key={card.href}
              href={card.href}
              style={{
                padding: 16,
                borderRadius: 'var(--r-4)',
                background: card.bg,
                border: '1px solid var(--c-border)',
                minHeight: 130,
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between',
                textDecoration: 'none',
                color: 'inherit',
              }}
            >
              {IconEl}
              <div>
                <div
                  style={{
                    fontFamily: 'var(--ff-display)',
                    fontSize: 17,
                    fontWeight: 500,
                    color: card.fg,
                    marginBottom: 4,
                  }}
                >
                  {card.titre}
                </div>
                <div style={{ fontSize: 11.5, color: 'var(--c-text-muted)' }}>
                  {card.description}
                </div>
              </div>
            </Link>
          )
        })}
      </div>

      {/* ── Messagerie ── */}
      <div style={{ padding: '14px 16px 0' }}>
        <Link
          href="/messagerie"
          style={{
            display: 'flex',
            gap: 12,
            alignItems: 'center',
            padding: 14,
            background: 'var(--c-surface)',
            borderRadius: 'var(--r-4)',
            border: '1px solid var(--c-border)',
            textDecoration: 'none',
            color: 'inherit',
          }}
        >
          <div
            style={{
              width: 42,
              height: 42,
              borderRadius: '50%',
              background: 'var(--c-violet-soft)',
              color: 'var(--c-violet)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              flexShrink: 0,
            }}
          >
            <I.chat size={22} />
          </div>
          <div style={{ flex: 1 }}>
            <div style={{ fontWeight: 600, fontSize: 14 }}>Messagerie</div>
            <div style={{ fontSize: 12, color: 'var(--c-text-muted)' }}>
              {user
                ? `${conversationCounts.total} conversation${conversationCounts.total !== 1 ? 's' : ''}${conversationCounts.unread > 0 ? ` · ${conversationCounts.unread} non lu${conversationCounts.unread !== 1 ? 's' : ''}` : ''}`
                : 'Connectez-vous pour accéder à la messagerie'}
            </div>
          </div>
          <ChevRight size={18} color="var(--c-text-muted)" />
        </Link>
      </div>

      {/* ── À ne pas manquer cette semaine ── */}
      {upcomingEvents.length > 0 ? (
        <>
          <div
            style={{
              display: 'flex',
              alignItems: 'baseline',
              justifyContent: 'space-between',
              padding: '20px 16px 8px',
            }}
          >
            <div
              style={{
                fontSize: 11,
                fontWeight: 600,
                letterSpacing: '0.08em',
                textTransform: 'uppercase',
                color: 'var(--c-text-muted)',
              }}
            >
              À ne pas manquer cette semaine
            </div>
          </div>
          <div style={{ padding: '0 16px 24px' }}>
            {upcomingEvents.map((event) => {
              const { jour, day, heure } = formatEventDate(event.dateDebut)
              const color = event.paroisseColor ?? 'var(--c-secondary)'
              const lieu = [event.paroisseName, heure].filter(Boolean).join(' · ')

              return (
                <Link
                  key={event.id}
                  href={`/communaute/calendrier/${event.id}`}
                  style={{
                    display: 'flex',
                    gap: 12,
                    alignItems: 'center',
                    padding: 12,
                    marginBottom: 8,
                    background: 'var(--c-surface)',
                    borderRadius: 'var(--r-4)',
                    border: '1px solid var(--c-border)',
                    textDecoration: 'none',
                    color: 'inherit',
                  }}
                >
                  <div
                    style={{
                      width: 50,
                      padding: 6,
                      borderRadius: 'var(--r-2)',
                      background: 'var(--c-neutral-100)',
                      textAlign: 'center',
                      color,
                      flexShrink: 0,
                    }}
                  >
                    <div
                      style={{
                        fontSize: 10,
                        fontWeight: 600,
                        textTransform: 'uppercase',
                        letterSpacing: '0.06em',
                      }}
                    >
                      {jour}
                    </div>
                    <div
                      style={{
                        fontFamily: 'var(--ff-display)',
                        fontSize: 22,
                        fontWeight: 600,
                        lineHeight: 1,
                      }}
                    >
                      {day}
                    </div>
                  </div>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div
                      style={{
                        fontWeight: 600,
                        fontSize: 14,
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                        whiteSpace: 'nowrap',
                      }}
                    >
                      {event.titre}
                    </div>
                    <div style={{ fontSize: 12, color: 'var(--c-text-muted)', marginTop: 2 }}>
                      {lieu !== '' ? lieu : (event.lieu ?? '')}
                    </div>
                  </div>
                  <ChevRight size={18} color="var(--c-text-muted)" />
                </Link>
              )
            })}
          </div>
        </>
      ) : null}
    </main>
  )
}
