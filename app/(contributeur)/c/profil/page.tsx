import Link from 'next/link'
import { SignOutButton } from '@clerk/nextjs'

import {
  Avatar,
  CFrame,
  CNavbar,
  CTopBar,
  ParishChip,
  RoleBadge,
  type ParishSlug,
  type Role,
} from '@/components/contributeur/primitives'
import { I, type IconName } from '@/components/contributeur/icons'
import { requireContributorAccess } from '@/lib/contributeur/require-access'
import type { Paroisse, Utilisateur } from '@/payload-types'

export const dynamic = 'force-dynamic'

export const metadata = { title: 'Profil' }

// ─── Mapping slug paroisse réel → slug ParishChip ───────────
const PARISH_SLUG: Record<string, ParishSlug> = {
  bethleem: 'bethleem',
  'notre-dame-des-enfants': 'nde',
  caissargues: 'caissargues',
  'saint-pierre': 'stpierre',
  'saint-cesaire': 'stcesaire',
}

function userParishSlugs(user: Utilisateur): ParishSlug[] {
  const out: ParishSlug[] = []
  const push = (p: number | Paroisse | null | undefined) => {
    if (!p || typeof p !== 'object') return
    const slug = PARISH_SLUG[p.slug]
    if (slug && !out.includes(slug)) out.push(slug)
  }
  push(user.paroisse)
  for (const p of user.paroissesContrib ?? []) push(p)
  return out
}

// ─── Données de démo (dev sans session, ?role=) ─────────────
const DEMO: Record<Role, { nom: string; email: string; paroisses: ParishSlug[]; public: boolean }> =
  {
    pretre: {
      nom: 'Père Olivier Martin',
      email: 'olivier.martin@nimes-sud.catholique.fr',
      paroisses: ['bethleem', 'nde-short', 'caissargues', 'stpierre', 'stcesaire'],
      public: true,
    },
    contributeur: {
      nom: 'Claire Roux',
      email: 'claire.roux@nimes-sud.catholique.fr',
      paroisses: ['nde'],
      public: false,
    },
    moderateur: {
      nom: 'Sandrine Auriol',
      email: 'sandrine.auriol@nimes-sud.catholique.fr',
      paroisses: ['bethleem', 'stcesaire'],
      public: false,
    },
    super: {
      nom: 'Yann Verdier',
      email: 'yann.verdier@nimes-sud.catholique.fr',
      paroisses: ['bethleem', 'nde-short', 'caissargues', 'stpierre', 'stcesaire'],
      public: true,
    },
  }

// ─── Rows ────────────────────────────────────────────────────
interface Row {
  icon: IconName
  title: string
  sub?: string
  href: string
  tileBg: string
  tileFg: string
  /** Fonctionnalité non branchée (maquette) — affiche un badge « Bientôt ». */
  soon?: boolean
}

function RowList({ rows }: { rows: Row[] }) {
  return (
    <div className="surface" style={{ padding: '0 14px' }}>
      {rows.map((r, i) => {
        const Icon = I[r.icon]
        return (
          <Link
            key={r.title}
            href={r.href}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 12,
              padding: '12px 0',
              borderBottom: i < rows.length - 1 ? '1px solid var(--c-hairline)' : 'none',
              textDecoration: 'none',
              color: 'inherit',
            }}
          >
            <span className="tile-icon" style={{ background: r.tileBg, color: r.tileFg }}>
              <Icon size={17} />
            </span>
            <span style={{ flex: 1, minWidth: 0 }}>
              <span style={{ display: 'block', fontSize: 13.5, fontWeight: 500 }}>{r.title}</span>
              {r.sub ? (
                <span
                  style={{
                    display: 'block',
                    fontSize: 11,
                    color: 'var(--c-text-muted)',
                    marginTop: 2,
                  }}
                >
                  {r.sub}
                </span>
              ) : null}
            </span>
            {r.soon ? (
              <span
                className="chip outline"
                style={{ height: 22, fontSize: 10.5, padding: '0 8px', flexShrink: 0 }}
              >
                Bientôt
              </span>
            ) : null}
            <I.chevronRight size={15} color="var(--c-text-mute2)" />
          </Link>
        )
      })}
    </div>
  )
}

function SectionLabel({ children }: { children: string }) {
  return (
    <div className="micro" style={{ color: 'var(--c-text-muted)', padding: '22px 16px 8px' }}>
      {children}
    </div>
  )
}

// ─── Page ────────────────────────────────────────────────────
export default async function ProfilPage({
  searchParams,
}: {
  searchParams: Promise<{ role?: string }>
}) {
  const params = await searchParams
  // Garde unifiée K7 : session staff exigée en prod, `?role=` en dev.
  const { uiRole: role, user } = await requireContributorAccess(params.role, {
    nextPath: '/c/profil',
  })

  const isDemo = !user
  const nom = user ? user.nom : DEMO[role].nom
  const email = user ? user.email : DEMO[role].email
  const photoUrl = user?.photoUrl ?? undefined
  const isPublic = user ? user.publicProfile === true : DEMO[role].public
  const paroisses = user ? userParishSlugs(user) : DEMO[role].paroisses

  const compte: Row[] = [
    {
      icon: 'user',
      title: 'Profil public',
      sub: isPublic ? 'Visible sur la page Équipe · bio, photo' : 'Privé · bio, photo, visibilité',
      href: '/parametres/profil',
      tileBg: 'var(--pastel-amber)',
      tileFg: 'var(--c-tertiary)',
    },
    {
      icon: 'bell',
      title: 'Préférences de notifications',
      sub: 'Email, push, récapitulatif quotidien',
      href: '/parametres/notifications',
      tileBg: 'var(--pastel-blue)',
      tileFg: 'var(--p-nde)',
    },
    {
      icon: 'palette',
      title: 'Apparence',
      sub: 'Thème, taille du texte, animations',
      href: '/parametres/apparence',
      tileBg: 'var(--pastel-rose)',
      tileFg: 'var(--lit-rose)',
    },
  ]

  const outils: Row[] = [
    {
      icon: 'people',
      title: 'Équipe',
      sub: 'Membres, rôles et affectations',
      href: '/c/equipe',
      tileBg: 'var(--pastel-blue)',
      tileFg: 'var(--p-nde)',
      soon: true,
    },
    {
      icon: 'mail',
      title: 'Newsletter',
      sub: 'Digest hebdomadaire des paroisses',
      href: '/c/newsletter',
      tileBg: 'var(--pastel-amber)',
      tileFg: 'var(--c-tertiary)',
      soon: true,
    },
    {
      icon: 'doc',
      title: 'Feuille paroissiale',
      sub: 'Éditions PDF de la semaine',
      href: '/c/feuille',
      tileBg: 'var(--pastel-rose)',
      tileFg: 'var(--lit-rose)',
      soon: true,
    },
    ...(role === 'super'
      ? [
          {
            icon: 'gear' as IconName,
            title: 'Paramètres globaux',
            sub: 'Branding, paroisses, intégrations',
            href: '/c/parametres',
            tileBg: 'var(--c-bg-2)',
            tileFg: 'var(--c-secondary)',
          },
        ]
      : []),
  ]

  return (
    <CFrame>
      <CTopBar role={role} />

      <div className="c-scroll">
        {/* En-tête identité */}
        <div style={{ padding: '14px 16px 4px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
            <Avatar name={nom} size={64} src={photoUrl} />
            <div style={{ minWidth: 0 }}>
              <h1
                style={{
                  fontFamily: 'var(--ff-display)',
                  fontSize: 22,
                  fontWeight: 600,
                  letterSpacing: '-0.02em',
                  lineHeight: 1.15,
                  margin: 0,
                }}
              >
                {nom}
              </h1>
              <div style={{ fontSize: 11.5, color: 'var(--c-text-muted)', marginTop: 3 }}>
                {email}
              </div>
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 6,
                  marginTop: 7,
                  flexWrap: 'wrap',
                }}
              >
                <RoleBadge role={role} />
                {isDemo ? (
                  <span
                    className="chip outline"
                    style={{ height: 22, fontSize: 9.5, padding: '0 8px' }}
                  >
                    Mode démo
                  </span>
                ) : null}
              </div>
            </div>
          </div>

          {/* Paroisses */}
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 12 }}>
            {paroisses.length > 0 ? (
              paroisses.map((slug) => <ParishChip key={slug} slug={slug} />)
            ) : (
              <span className="chip outline">Ensemble paroissial</span>
            )}
          </div>
        </div>

        <SectionLabel>Mon compte</SectionLabel>
        <div style={{ padding: '0 14px' }}>
          <RowList rows={compte} />
        </div>

        <SectionLabel>Outils</SectionLabel>
        <div style={{ padding: '0 14px' }}>
          <RowList rows={outils} />
        </div>

        <SectionLabel>Session</SectionLabel>
        <div style={{ padding: '0 14px 28px' }}>
          <SignOutButton redirectUrl="/c/connexion">
            <button
              type="button"
              className="btn btn-block"
              style={{
                background: 'transparent',
                color: 'var(--c-warning)',
                border: '1px solid var(--c-border-2)',
              }}
            >
              <I.logout size={15} /> Se déconnecter
            </button>
          </SignOutButton>

          <div
            style={{
              textAlign: 'center',
              marginTop: 18,
              fontSize: 10,
              color: 'var(--c-text-mute2)',
              fontFamily: 'var(--ff-mono)',
            }}
          >
            admin.nimes-sud.catholique.fr · v1.0.0
          </div>
        </div>
      </div>

      <CNavbar active="profil" role={role} />
    </CFrame>
  )
}
