/* eslint-disable jsx-a11y/aria-role */
import Link from 'next/link'

import {
  CFrame,
  CNavbar,
  CSecH,
  CTopBar,
  Display,
  StatusBar,
} from '@/components/contributeur/primitives'
import { I, type IconName } from '@/components/contributeur/icons'

export const dynamic = 'force-dynamic'

export const metadata = { title: 'Outils paroissiaux' }

interface Row {
  i: IconName
  t: string
  s: string
  c: string
  href: string
}

const CREATION: Row[] = [
  {
    i: 'candle',
    t: 'Homélies & pensées du jour',
    s: '12 publiées · 1 programmée',
    c: 'var(--c-or)',
    href: '/c/homelies',
  },
  {
    i: 'candle',
    t: 'Intentions de prière',
    s: '14 à traiter',
    c: 'var(--c-or)',
    href: '/c/intentions',
  },
  {
    i: 'cross',
    t: 'Vie sacramentelle',
    s: 'Décès · mariages · baptêmes',
    c: 'var(--p-stpierre)',
    href: '/c/vie-paroisse/nouveau',
  },
  {
    i: 'people',
    t: 'Groupes & mouvements',
    s: '8 actifs',
    c: 'var(--c-primary)',
    href: '/c/groupes',
  },
  {
    i: 'handHeart',
    t: 'Missions de bénévolat',
    s: '18 ouvertes · 4 urgentes',
    c: 'var(--c-primary)',
    href: '/c/missions',
  },
]

const COMM: Row[] = [
  {
    i: 'mail',
    t: 'Newsletter hebdo',
    s: 'Prochain envoi vendredi · 1 248 abonnés',
    c: 'var(--p-nde)',
    href: '/c/newsletter',
  },
  {
    i: 'doc',
    t: 'Feuille paroissiale',
    s: '5 éditions · semaine 20',
    c: 'var(--p-bethleem)',
    href: '/c/feuille',
  },
  {
    i: 'bell',
    t: 'Notifications push',
    s: 'Tester · gérer audiences',
    c: 'var(--c-primary)',
    href: '/c/notifications',
  },
]

const ADMIN: Row[] = [
  {
    i: 'euro',
    t: 'Campagnes de dons',
    s: 'Sync diocèse · 3 actives',
    c: 'var(--c-tertiary-2)',
    href: '/c/parametres',
  },
  {
    i: 'refresh',
    t: 'Sync WordPress diocèse',
    s: 'OK · dernier push 09:00',
    c: 'var(--c-sage)',
    href: '/c/parametres',
  },
  {
    i: 'download',
    t: 'Backups & restauration',
    s: '04:02 ce matin · OK',
    c: 'var(--c-sage)',
    href: '/c/parametres',
  },
  {
    i: 'gear',
    t: 'Paramètres globaux',
    s: 'Branding · paroisses · intégrations',
    c: 'var(--c-text-muted)',
    href: '/c/parametres',
  },
]

const ACCOUNT: Row[] = [
  {
    i: 'user',
    t: 'Profil & affectations',
    s: 'P. Olivier · 5 paroisses',
    c: 'var(--c-primary)',
    href: '/c/compte',
  },
  {
    i: 'bell',
    t: 'Mes préférences notifications',
    s: 'Email · push · digest',
    c: 'var(--c-primary)',
    href: '/c/compte',
  },
  {
    i: 'palette',
    t: 'Apparence',
    s: 'Auto · clair · sombre',
    c: 'var(--c-primary)',
    href: '/c/compte',
  },
  {
    i: 'logout',
    t: 'Se déconnecter',
    s: '',
    c: 'var(--c-warning)',
    href: '/c/connexion',
  },
]

function RowList({ rows, last }: { rows: Row[]; last?: boolean }) {
  return (
    <div className="surface" style={{ padding: '0 14px' }}>
      {rows.map((it, i) => {
        const Icon = I[it.i]
        return (
          <Link
            key={i}
            href={it.href}
            style={{
              display: 'flex',
              padding: '13px 0',
              borderBottom: i < rows.length - 1 ? '1px solid var(--c-border)' : 'none',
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
                background: `${it.c}1A`,
                color: it.c,
                display: 'grid',
                placeItems: 'center',
                flexShrink: 0,
              }}
            >
              <Icon size={15} />
            </div>
            <div style={{ flex: 1, minWidth: 0 }}>
              <div
                style={{
                  fontSize: 13,
                  fontWeight: 500,
                  color: it.c === 'var(--c-warning)' ? 'var(--c-warning)' : 'var(--c-text)',
                }}
              >
                {it.t}
              </div>
              {it.s ? (
                <div style={{ fontSize: 10.5, color: 'var(--c-text-muted)', marginTop: 2 }}>
                  {it.s}
                </div>
              ) : null}
            </div>
            {it.c !== 'var(--c-warning)' ? (
              <I.chevronRight size={14} color="var(--c-text-mute2)" />
            ) : null}
          </Link>
        )
      })}
      {}
      {last}
    </div>
  )
}

export default function PlusPage() {
  return (
    <CFrame>
      <StatusBar />
      <CTopBar role="pretre" badge={4} />

      <div className="c-scroll" style={{ paddingBottom: 110 }}>
        <div style={{ padding: '0 16px 6px' }}>
          <Display size={26}>
            Outils <span className="display-italic">paroissiaux</span>
          </Display>
          <p className="body-sm" style={{ marginTop: 6 }}>
            Tout ce que vous utilisez moins souvent.
          </p>
        </div>

        <CSecH title="Création" />
        <div style={{ padding: '0 14px' }}>
          <RowList rows={CREATION} />
        </div>

        <CSecH title="Communication" />
        <div style={{ padding: '0 14px' }}>
          <RowList rows={COMM} />
        </div>

        <CSecH title="Administration" />
        <div style={{ padding: '0 14px' }}>
          <RowList rows={ADMIN} />
        </div>

        <CSecH title="Mon compte" />
        <div style={{ padding: '0 14px 24px' }}>
          <RowList rows={ACCOUNT} />
          <div
            style={{
              textAlign: 'center',
              marginTop: 16,
              fontSize: 9.5,
              color: 'var(--c-text-mute2)',
              fontFamily: 'var(--ff-mono)',
            }}
          >
            admin.nimes-sud.catholique.fr · v1.0.0
          </div>
        </div>
      </div>

      <CNavbar active="plus" role="pretre" badge={{ contenu: 3 }} />
    </CFrame>
  )
}
