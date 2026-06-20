import type { Metadata } from 'next'
import Image from 'next/image'
import Link from 'next/link'

import { getPayload } from '@/lib/payload'
import { buildPageMetadata } from '@/lib/seo/build-page-metadata'
import { getCurrentUser } from '@/lib/auth/getCurrentUser'
import { createServerClient } from '@/lib/supabase/server'
import { ChevRight, HandHeart, I } from '@/components/design-system/primitives'
import { FadeGroup, FadeItem, SpotlightCard } from '@/components/effects'
import { ILLUSTRATIONS } from '@/lib/images/catalog'
import { paroisseColor as canonicalParoisseColor } from '@/lib/paroisses/colors'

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
        firstParoisse && typeof firstParoisse === 'object' && 'slug' in firstParoisse
          ? (canonicalParoisseColor((firstParoisse as { slug?: string }).slug) ?? null)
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

  const secondaryDestinations = [
    {
      href: '/communaute/groupes',
      titre: 'Groupes',
      meta:
        groupesCount > 0
          ? `${groupesCount} groupe${groupesCount !== 1 ? 's' : ''} paroissiaux`
          : 'Chorale, caté, scouts, mouvements',
      bg: 'var(--c-bleu-soft)',
      fg: 'var(--c-bleu)',
      icon: 'people' as const,
      iconType: 'I' as const,
    },
    {
      href: '/communaute/benevolat',
      titre: 'Bénévolat',
      meta:
        missionsCount > 0
          ? `${missionsCount} mission${missionsCount !== 1 ? 's' : ''} ouverte${missionsCount !== 1 ? 's' : ''}`
          : 'Donner un coup de main',
      bg: 'var(--c-rose-soft)',
      fg: 'var(--c-rouge)',
      icon: 'handHeart' as const,
      iconType: 'HandHeart' as const,
    },
    {
      href: '/communaute/annonces',
      titre: 'Petites annonces',
      meta: 'Entre paroissiens',
      bg: 'var(--c-or-soft)',
      fg: 'var(--c-or)',
      icon: 'chatBubble' as const,
      iconType: 'ChatBubble' as const,
    },
    {
      href: '/demarches',
      titre: 'Démarches',
      meta: 'Baptême, mariage, obsèques',
      bg: 'var(--c-violet-soft)',
      fg: 'var(--c-violet)',
      icon: 'book' as const,
      iconType: 'I' as const,
    },
  ]

  return (
    <div className="communaute-hub" style={{ paddingBottom: 90 }}>
      <div className="communaute-grid">
        <div className="communaute-area-header">
          {/* ── En-tête — single eyebrow governs the page ── */}
          <div style={{ padding: '12px 16px 4px' }}>
            <div
              style={{
                fontSize: 11,
                fontWeight: 500,
                letterSpacing: '0.14em',
                textTransform: 'uppercase',
                color: 'var(--c-text-muted)',
                marginBottom: 6,
              }}
            >
              Ensemble paroissial
            </div>
            <h1
              style={{
                fontFamily: 'var(--ff-display)',
                fontSize: 'clamp(28px, 7vw, 36px)',
                fontWeight: 500,
                lineHeight: 1.0,
                letterSpacing: '-0.025em',
                color: 'var(--c-text)',
                margin: 0,
                textWrap: 'balance',
              }}
            >
              La communauté
            </h1>
            <p
              style={{
                fontSize: 14,
                color: 'var(--c-text-muted)',
                marginTop: 10,
                marginBottom: 0,
                lineHeight: 1.5,
                maxWidth: '50ch',
              }}
            >
              Calendrier, groupes, missions, échanges. Tout ce qui fait vivre nos paroisses.
            </p>
          </div>
        </div>

        <div className="communaute-area-main">
          {/* ── Calendrier — hero destination (full-width, photo Sénanque) ── */}
          <Link
            href="/communaute/calendrier"
            style={{
              display: 'block',
              margin: '18px 16px 0',
              padding: '22px 22px 20px',
              borderRadius: 'var(--r-6)',
              background: `
            radial-gradient(circle at 100% 0%, rgba(253, 103, 3, 0.25) 0%, transparent 55%),
            radial-gradient(circle at 0% 100%, rgba(234, 226, 248, 0.18) 0%, transparent 50%),
            var(--c-primary)
          `,
              color: '#ffffff',
              textDecoration: 'none',
              boxShadow: 'var(--sh-2)',
              position: 'relative',
              overflow: 'hidden',
            }}
          >
            {/* Photo en fond, fondue vers le sage profond pour garder le contraste AAA du texte */}
            <Image
              src={ILLUSTRATIONS.senanque.src}
              alt=""
              fill
              sizes="(max-width: 768px) 100vw, 720px"
              style={{
                objectFit: 'cover',
                objectPosition: 'center 65%',
                opacity: 0.32,
                maskImage: 'linear-gradient(to left, black 30%, transparent 85%)',
                WebkitMaskImage: 'linear-gradient(to left, black 30%, transparent 85%)',
              }}
              aria-hidden="true"
              priority={false}
            />
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'flex-start',
                gap: 12,
                position: 'relative',
              }}
            >
              <div style={{ flex: 1, minWidth: 0 }}>
                <div
                  style={{
                    fontSize: 11,
                    fontWeight: 500,
                    letterSpacing: '0.14em',
                    textTransform: 'uppercase',
                    color: 'color-mix(in srgb, var(--c-neutral-50) 78%, transparent)',
                    marginBottom: 10,
                  }}
                >
                  Calendrier
                </div>
                <div
                  style={{
                    fontFamily: 'var(--ff-display)',
                    fontSize: 'clamp(24px, 6vw, 30px)',
                    fontWeight: 500,
                    lineHeight: 1.0,
                    letterSpacing: '-0.025em',
                    color: 'var(--c-neutral-50)',
                    textWrap: 'balance',
                  }}
                >
                  {upcomingEvents.length > 0
                    ? `${upcomingEvents.length} rendez-vous cette semaine`
                    : 'Messes, événements, fêtes'}
                </div>
                <div
                  style={{
                    marginTop: 12,
                    fontSize: 13,
                    color: 'color-mix(in srgb, var(--c-neutral-50) 88%, transparent)',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 6,
                  }}
                >
                  Voir l&apos;agenda
                  <span aria-hidden="true">→</span>
                </div>
              </div>
              <div
                style={{
                  flexShrink: 0,
                  width: 52,
                  height: 52,
                  borderRadius: 'var(--r-3)',
                  background: 'rgba(255,255,255,0.12)',
                  border: '1px solid rgba(255,255,255,0.18)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: 'var(--c-neutral-50)',
                }}
              >
                <I.calendar size={26} color="var(--c-neutral-50)" />
              </div>
            </div>
          </Link>

          {/* ── Secondary destinations — stagger d'entrée + halo au survol.
          2 colonnes en desktop pour combler la largeur. ── */}
          <FadeGroup className="flex flex-col gap-2 px-4 pt-3 lg:grid lg:grid-cols-2 lg:gap-2.5">
            {secondaryDestinations.map((dest) => {
              const RawIcon =
                dest.iconType === 'HandHeart'
                  ? HandHeart
                  : dest.iconType === 'ChatBubble'
                    ? I.chatBubble
                    : I[dest.icon]
              return (
                <FadeItem key={dest.href}>
                  <SpotlightCard className="rounded-[14px] border border-[var(--c-border)] bg-[var(--c-surface)]">
                    <Link
                      href={dest.href}
                      style={{
                        display: 'flex',
                        gap: 14,
                        alignItems: 'center',
                        padding: '14px 16px',
                        textDecoration: 'none',
                        color: 'inherit',
                      }}
                    >
                      <div
                        style={{
                          width: 42,
                          height: 42,
                          borderRadius: 'var(--r-3)',
                          background: dest.bg,
                          color: dest.fg,
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          flexShrink: 0,
                        }}
                        aria-hidden="true"
                      >
                        <RawIcon size={20} color={dest.fg} />
                      </div>
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <div
                          style={{
                            fontFamily: 'var(--ff-display)',
                            fontSize: 17,
                            fontWeight: 500,
                            lineHeight: 1.15,
                            letterSpacing: '-0.01em',
                            color: 'var(--c-text)',
                          }}
                        >
                          {dest.titre}
                        </div>
                        <div
                          style={{
                            fontSize: 12.5,
                            color: 'var(--c-text-muted)',
                            marginTop: 2,
                          }}
                        >
                          {dest.meta}
                        </div>
                      </div>
                      <ChevRight size={18} color="var(--c-text-faint)" />
                    </Link>
                  </SpotlightCard>
                </FadeItem>
              )
            })}
          </FadeGroup>
        </div>

        <div className="communaute-area-aside">
          {/* ── Messagerie ── */}
          <div style={{ padding: '14px 16px 0' }}>
            <Link
              href="/messagerie"
              className="tap"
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

          {/* ── Cette semaine — Playfair display heading (no second eyebrow) ── */}
          {upcomingEvents.length > 0 ? (
            <>
              <div
                style={{
                  display: 'flex',
                  alignItems: 'baseline',
                  justifyContent: 'space-between',
                  padding: '28px 16px 10px',
                }}
              >
                <h2
                  style={{
                    fontFamily: 'var(--ff-display)',
                    fontSize: 22,
                    fontWeight: 500,
                    letterSpacing: '-0.015em',
                    color: 'var(--c-text)',
                    margin: 0,
                  }}
                >
                  Cette semaine
                </h2>
                <Link
                  href="/communaute/calendrier"
                  style={{
                    fontSize: 12,
                    fontWeight: 500,
                    color: 'var(--c-secondary)',
                    textDecoration: 'none',
                  }}
                >
                  Tout voir →
                </Link>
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
        </div>
      </div>
    </div>
  )
}
