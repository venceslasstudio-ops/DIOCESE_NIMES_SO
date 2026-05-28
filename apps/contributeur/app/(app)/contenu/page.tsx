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

export const dynamic = 'force-dynamic'

const SECTIONS: {
  title: string
  items: { icon: React.ReactNode; t: string; s: string; href: string; c: string }[]
}[] = [
  {
    title: 'Publier',
    items: [
      {
        icon: <Megaphone size={15} />,
        t: 'Annonces',
        s: '34 publiées · 3 en attente',
        href: '/contenu/annonces',
        c: 'var(--c-primary)',
      },
      {
        icon: <Calendar size={15} />,
        t: 'Événements',
        s: '58 prévus · 12 inscriptions',
        href: '/contenu/evenements',
        c: 'var(--p-bethleem)',
      },
      {
        icon: <Flame size={15} />,
        t: 'Homélies & pensées',
        s: '12 publiées · 1 programmée',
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
        s: 'Envoi vendredi · 1 248 abonnés',
        href: '/contenu/newsletter',
        c: 'var(--p-nde)',
      },
      {
        icon: <FileText size={15} />,
        t: 'Feuille paroissiale',
        s: '5 éditions · semaine 20',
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
        s: '14 à traiter',
        href: '/intentions',
        c: 'var(--c-or)',
      },
      {
        icon: <HandHeart size={15} />,
        t: 'Missions bénévoles',
        s: '18 ouvertes · 4 urgentes',
        href: '/missions',
        c: 'var(--c-primary)',
      },
      {
        icon: <Users size={15} />,
        t: 'Groupes & mouvements',
        s: '8 actifs',
        href: '/groupes',
        c: 'var(--c-primary)',
      },
    ],
  },
]

export default function ContenuHubPage() {
  return (
    <>
      <CTopBar badge={4} />
      <main className="contrib-scroll">
        <section style={{ padding: '0 16px 6px' }}>
          <Display size={26}>
            Contenu <span className="display-italic">paroissial</span>
          </Display>
          <p className="body-sm" style={{ marginTop: 6 }}>
            Tout ce que vous publiez pour les paroissiens.
          </p>
        </section>

        {SECTIONS.map((sec) => (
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
                      <div
                        style={{
                          fontSize: 10.5,
                          color: 'var(--c-text-muted)',
                          marginTop: 2,
                        }}
                      >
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
