import Link from 'next/link'
import {
  Calendar,
  ChevronRight,
  FileText,
  Flame,
  HandHeart,
  Mail,
  Megaphone,
  Users,
} from 'lucide-react'
import { Display } from '@/components/ui/display'
import { CSecH } from '@/components/shell/c-section'
import { CTopBar } from '@/components/shell/c-top-bar'
import { CFab } from '@/components/shell/c-fab'
import { getCurrentUser } from '@/lib/auth/get-current-user'
import { getAnnoncesCounts } from '@/lib/data/get-annonces'
import { getEvenements } from '@/lib/data/get-evenements'
import { getHomelies } from '@/lib/data/get-homelies'
import { getIntentionsCount } from '@/lib/data/get-intentions'
import { getMissions } from '@/lib/data/get-missions'

export const dynamic = 'force-dynamic'

export default async function ContenuHubPage() {
  const user = await getCurrentUser()
  const role = user?.role ?? 'contributeur'
  const paroisseIds = user?.paroisseIds ?? []
  const isContribOnly = role === 'contributeur'

  const [annoncesCounts, evts, homelies, intentions, missions] = await Promise.all([
    getAnnoncesCounts({ role, paroisseIds }),
    getEvenements({
      fromIso: new Date().toISOString(),
      paroisseIds: isContribOnly ? paroisseIds : undefined,
      limit: 200,
    }),
    getHomelies({ paroisseIds: isContribOnly ? paroisseIds : undefined, limit: 30 }),
    getIntentionsCount(),
    getMissions({ paroisseIds: isContribOnly ? paroisseIds : undefined, limit: 50 }),
  ])

  const missionsUrgentes = missions.filter((m) => m.isUrgent).length
  const missionsOuvertes = missions.filter((m) => m.statut === 'ouverte').length

  const sections: {
    title: string
    items: { icon: React.ReactNode; t: string; s: string; href: string; c: string }[]
  }[] = [
    {
      title: 'Publier',
      items: [
        {
          icon: <Megaphone size={15} />,
          t: 'Annonces',
          s: `${String(annoncesCounts.total)} publiée${annoncesCounts.total === 1 ? '' : 's'} · ${String(annoncesCounts.pending)} en attente`,
          href: '/contenu/annonces',
          c: 'var(--c-primary)',
        },
        {
          icon: <Calendar size={15} />,
          t: 'Événements',
          s: `${String(evts.length)} à venir`,
          href: '/contenu/evenements',
          c: 'var(--p-bethleem)',
        },
        {
          icon: <Flame size={15} />,
          t: 'Homélies & pensées',
          s: `${String(homelies.length)} publiée${homelies.length === 1 ? '' : 's'}`,
          href: '/contenu/homelies',
          c: 'var(--c-or)',
        },
      ],
    },
    {
      title: 'Communication',
      items: [
        {
          icon: <Mail size={15} />,
          t: 'Newsletter hebdo',
          s: 'À venir',
          href: '/contenu/newsletter',
          c: 'var(--p-nde)',
        },
        {
          icon: <FileText size={15} />,
          t: 'Feuille paroissiale',
          s: 'À venir',
          href: '/contenu/feuille',
          c: 'var(--p-bethleem)',
        },
      ],
    },
    {
      title: 'Vie paroissiale',
      items: [
        {
          icon: <Users size={15} />,
          t: 'Intentions de prière',
          s: `${String(intentions.pending)} à traiter`,
          href: '/intentions',
          c: 'var(--c-or)',
        },
        {
          icon: <HandHeart size={15} />,
          t: 'Missions bénévoles',
          s: `${String(missionsOuvertes)} ouverte${missionsOuvertes === 1 ? '' : 's'} · ${String(missionsUrgentes)} urgente${missionsUrgentes === 1 ? '' : 's'}`,
          href: '/missions',
          c: 'var(--c-primary)',
        },
        {
          icon: <Users size={15} />,
          t: 'Groupes & mouvements',
          s: 'Annuaire',
          href: '/groupes',
          c: 'var(--c-primary)',
        },
      ],
    },
  ]

  const badge = annoncesCounts.pending + intentions.pending

  return (
    <>
      <CTopBar badge={badge} />
      <main className="contrib-scroll">
        <section style={{ padding: '0 16px 6px' }}>
          <Display size={26}>
            Contenu <span className="display-italic">paroissial</span>
          </Display>
          <p className="body-sm" style={{ marginTop: 6 }}>
            Tout ce que vous publiez pour les paroissiens.
          </p>
        </section>

        {sections.map((sec) => (
          <div key={sec.title}>
            <CSecH title={sec.title} />
            <div style={{ padding: '0 14px' }}>
              <div className="surface" style={{ padding: '0 14px' }}>
                {sec.items.map((it, i) => (
                  <Link
                    key={it.t}
                    href={it.href}
                    style={{
                      display: 'flex',
                      padding: '13px 0',
                      borderBottom: i < sec.items.length - 1 ? '1px solid var(--c-border)' : 'none',
                      alignItems: 'center',
                      gap: 12,
                      textDecoration: 'none',
                      color: 'inherit',
                    }}
                  >
                    <div
                      style={{
                        width: 36,
                        height: 36,
                        borderRadius: 10,
                        background: `color-mix(in srgb, ${it.c} 12%, transparent)`,
                        color: it.c,
                        display: 'grid',
                        placeItems: 'center',
                        flexShrink: 0,
                      }}
                    >
                      {it.icon}
                    </div>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ fontSize: 13, fontWeight: 500 }}>{it.t}</div>
                      <div style={{ fontSize: 10.5, color: 'var(--c-text-muted)', marginTop: 2 }}>
                        {it.s}
                      </div>
                    </div>
                    <ChevronRight size={14} color="var(--c-text-mute2)" />
                  </Link>
                ))}
              </div>
            </div>
          </div>
        ))}
        <div style={{ height: 24 }} />
      </main>
      <CFab label="Créer" />
    </>
  )
}
