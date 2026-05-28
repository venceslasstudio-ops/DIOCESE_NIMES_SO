import Link from 'next/link'
import type { ReactNode } from 'react'
import {
  Bell,
  ChevronRight,
  Cross,
  Download,
  Euro,
  FileText,
  Flame,
  HandHeart,
  LogOut,
  Mail,
  Palette,
  RefreshCw,
  Settings,
  User,
  Users,
} from 'lucide-react'
import { Display } from '@/components/ui/display'
import { CSecH } from '@/components/shell/c-section'
import { CTopBar } from '@/components/shell/c-top-bar'

export const dynamic = 'force-dynamic'

type Item = {
  icon: ReactNode
  t: string
  s: string
  c: string
  href?: string
  warn?: boolean
}

const CREATION: Item[] = [
  {
    icon: <Flame size={15} />,
    t: 'Homélies & pensées du jour',
    s: '12 publiées · 1 programmée',
    c: 'var(--c-or)',
    href: '/contenu/homelies',
  },
  {
    icon: <Flame size={15} />,
    t: 'Intentions de prière',
    s: '14 à traiter',
    c: 'var(--c-or)',
    href: '/intentions',
  },
  {
    icon: <Cross size={15} />,
    t: 'Vie sacramentelle',
    s: 'Décès · mariages · baptêmes',
    c: 'var(--p-stpierre)',
    href: '/vie-paroissiale/deces',
  },
  {
    icon: <Users size={15} />,
    t: 'Groupes & mouvements',
    s: '8 actifs',
    c: 'var(--c-primary)',
    href: '/groupes',
  },
  {
    icon: <HandHeart size={15} />,
    t: 'Missions de bénévolat',
    s: '18 ouvertes · 4 urgentes',
    c: 'var(--c-primary)',
    href: '/missions',
  },
]

const COMM: Item[] = [
  {
    icon: <Mail size={15} />,
    t: 'Newsletter hebdo',
    s: 'Prochain envoi vendredi · 1 248 abonnés',
    c: 'var(--p-nde)',
    href: '/contenu/newsletter',
  },
  {
    icon: <FileText size={15} />,
    t: 'Feuille paroissiale',
    s: '5 éditions · semaine 20',
    c: 'var(--p-bethleem)',
    href: '/contenu/feuille',
  },
  {
    icon: <Bell size={15} />,
    t: 'Notifications push',
    s: 'Tester · gérer audiences',
    c: 'var(--c-primary)',
    href: '/notifications',
  },
]

const ADMIN: Item[] = [
  {
    icon: <Euro size={15} />,
    t: 'Campagnes de dons',
    s: 'Sync diocèse · 3 actives',
    c: 'var(--c-tertiary-2)',
  },
  {
    icon: <RefreshCw size={15} />,
    t: 'Sync WordPress diocèse',
    s: 'OK · dernier push 09:00',
    c: 'var(--c-sage)',
  },
  {
    icon: <Download size={15} />,
    t: 'Backups & restauration',
    s: '04:02 ce matin · OK',
    c: 'var(--c-sage)',
  },
  {
    icon: <Settings size={15} />,
    t: 'Paramètres globaux',
    s: 'Branding · paroisses · intégrations',
    c: 'var(--c-text-muted)',
    href: '/parametres',
  },
]

const ACCOUNT: Item[] = [
  {
    icon: <User size={15} />,
    t: 'Profil & affectations',
    s: 'P. Olivier · 5 paroisses',
    c: 'var(--c-primary)',
    href: '/compte',
  },
  {
    icon: <Bell size={15} />,
    t: 'Mes préférences notifications',
    s: 'Email · push · digest',
    c: 'var(--c-primary)',
    href: '/compte',
  },
  {
    icon: <Palette size={15} />,
    t: 'Apparence',
    s: 'Auto · clair · sombre',
    c: 'var(--c-primary)',
    href: '/compte',
  },
  {
    icon: <LogOut size={15} />,
    t: 'Se déconnecter',
    s: '',
    c: 'var(--c-warning)',
    warn: true,
  },
]

function Section({ title, items }: { title: string; items: Item[] }) {
  return (
    <>
      <CSecH title={title} />
      <div style={{ padding: '0 14px' }}>
        <div className="surface" style={{ padding: '0 14px' }}>
          {items.map((it, i) => {
            const inner = (
              <>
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
                  <div
                    style={{
                      fontSize: 13,
                      fontWeight: 500,
                      color: it.warn ? 'var(--c-warning)' : 'var(--c-text)',
                    }}
                  >
                    {it.t}
                  </div>
                  {it.s && (
                    <div
                      style={{
                        fontSize: 10.5,
                        color: 'var(--c-text-muted)',
                        marginTop: 2,
                      }}
                    >
                      {it.s}
                    </div>
                  )}
                </div>
                {!it.warn && <ChevronRight size={14} color="var(--c-text-mute2)" />}
              </>
            )

            const style = {
              display: 'flex',
              padding: '13px 0',
              borderBottom: i < items.length - 1 ? '1px solid var(--c-border)' : 'none',
              alignItems: 'center',
              gap: 12,
              textDecoration: 'none',
              color: 'inherit',
            } as const

            if (it.href) {
              return (
                <Link key={it.t} href={it.href} style={style}>
                  {inner}
                </Link>
              )
            }
            return (
              <div key={it.t} style={style}>
                {inner}
              </div>
            )
          })}
        </div>
      </div>
    </>
  )
}

export default function PlusPage() {
  return (
    <>
      <CTopBar badge={4} />
      <main className="contrib-scroll" style={{ paddingBottom: 110 }}>
        <div style={{ padding: '0 16px 6px' }}>
          <Display size={26}>
            Outils <span className="display-italic">paroissiaux</span>
          </Display>
          <p className="body-sm" style={{ marginTop: 6 }}>
            Tout ce que vous utilisez moins souvent.
          </p>
        </div>

        <Section title="Création" items={CREATION} />
        <Section title="Communication" items={COMM} />
        <Section title="Administration" items={ADMIN} />
        <Section title="Mon compte" items={ACCOUNT} />

        <div
          style={{
            padding: '0 14px 24px',
            textAlign: 'center',
            marginTop: 16,
            fontSize: 9.5,
            color: 'var(--c-text-mute2)',
            fontFamily: 'var(--ff-mono)',
          }}
        >
          admin.nimes-sud.catholique.fr · v1.0.0
        </div>
      </main>
    </>
  )
}
