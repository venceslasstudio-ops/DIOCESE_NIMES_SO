import { CFrame, CNavbar, CTopBar, StatusBar } from '@/components/contributeur/primitives'
import { I, type IconName } from '@/components/contributeur/icons'
import { DemoBanner } from '@/components/contributeur/demo-banner'
import { requireModerationAccess } from '@/lib/contributeur/moderation-auth'

export const dynamic = 'force-dynamic'

export const metadata = { title: "Journal d'audit" }

interface Entry {
  t: string
  d: string
  who: string
  what: string
  target: string
  icon: IconName
  c: string
}

const ENTRIES: Entry[] = [
  {
    t: '10:42',
    d: "Aujourd'hui",
    who: 'Modérateur · S. Auriol',
    what: 'a supprimé un commentaire',
    target: 'Sur « Campagne Carême »',
    icon: 'trash',
    c: 'var(--c-warning)',
  },
  {
    t: '10:38',
    d: "Aujourd'hui",
    who: 'Modérateur · S. Auriol',
    what: 'a averti',
    target: 'François Penot',
    icon: 'warning',
    c: 'var(--c-or)',
  },
  {
    t: '09:21',
    d: "Aujourd'hui",
    who: 'Prêtre · P. Olivier M.',
    what: 'a publié',
    target: '« Pèlerinage de Lourdes »',
    icon: 'mega',
    c: 'var(--c-sage)',
  },
  {
    t: '08:14',
    d: "Aujourd'hui",
    who: 'Super-admin · Y. Vidal',
    what: 'a modifié les paramètres push',
    target: 'Notifications globales',
    icon: 'gear',
    c: 'var(--c-tertiary-2)',
  },
  {
    t: '22:18',
    d: 'Hier',
    who: 'Prêtre · P. Marc D.',
    what: 'a refusé un brouillon',
    target: '« Repas partagé » (Claire R.)',
    icon: 'close',
    c: 'var(--c-warning)',
  },
  {
    t: '20:02',
    d: 'Hier',
    who: 'Système',
    what: 'a synchronisé',
    target: '12 événements → WordPress diocèse',
    icon: 'refresh',
    c: 'var(--c-text-muted)',
  },
  {
    t: '16:45',
    d: 'Hier',
    who: 'Contributeur · C. Roux',
    what: 'a envoyé pour validation',
    target: '« Kermesse 2026 »',
    icon: 'upload',
    c: 'var(--c-primary)',
  },
]

export default async function AuditLogPage({
  searchParams,
}: {
  searchParams: Promise<{ role?: string }>
}) {
  const params = await searchParams
  const { uiRole } = await requireModerationAccess(params.role)
  const backHref = params.role ? `/c/moderation?role=${params.role}` : '/c/moderation'
  return (
    <CFrame>
      <StatusBar />
      <CTopBar
        role={uiRole}
        back={backHref}
        title="Journal d'audit"
        subtitle="3 425 entrées · 30 derniers jours"
        action={
          <button
            type="button"
            aria-label="Exporter"
            style={{
              width: 36,
              height: 36,
              borderRadius: 12,
              background: 'var(--c-surface)',
              border: '1px solid var(--c-border)',
              display: 'grid',
              placeItems: 'center',
              color: 'var(--c-primary)',
            }}
          >
            <I.download size={15} />
          </button>
        }
      />

      <div className="c-scroll" style={{ paddingBottom: 110 }}>
        <DemoBanner />
        <div style={{ padding: '4px 14px 10px' }}>
          <div
            style={{
              display: 'flex',
              gap: 8,
              alignItems: 'center',
              height: 40,
              padding: '0 14px',
              background: 'var(--c-surface)',
              border: '1px solid var(--c-border)',
              borderRadius: 12,
            }}
          >
            <I.search size={14} color="var(--c-text-muted)" />
            <input
              style={{
                flex: 1,
                background: 'transparent',
                border: 'none',
                outline: 'none',
                fontFamily: 'inherit',
                fontSize: 12.5,
              }}
              placeholder="Recherche : action, utilisateur, cible…"
              aria-label="Rechercher dans le journal"
            />
          </div>
        </div>

        <div
          style={{
            padding: '0 14px 8px',
            display: 'flex',
            gap: 6,
            overflowX: 'auto',
            scrollbarWidth: 'none',
          }}
        >
          <span className="chip dark">Toutes</span>
          <span className="chip outline">Publications</span>
          <span className="chip outline">Modération</span>
          <span className="chip outline">Suppressions</span>
          <span className="chip outline">Comptes</span>
          <span className="chip outline">Configuration</span>
        </div>

        <div
          style={{
            padding: '0 14px 8px',
            display: 'flex',
            gap: 6,
            overflowX: 'auto',
            scrollbarWidth: 'none',
            fontSize: 10,
          }}
        >
          <span className="chip outline" style={{ fontSize: 9.5 }}>
            Toute personne
          </span>
          <span className="chip outline" style={{ fontSize: 9.5 }}>
            Période : 7 j
          </span>
          <span className="chip outline" style={{ fontSize: 9.5 }}>
            Toute paroisse
          </span>
        </div>

        {/* Timeline */}
        <div style={{ padding: '8px 16px' }}>
          {ENTRIES.map((e, i) => {
            const Icon = I[e.icon]
            const prev = i > 0 ? ENTRIES[i - 1] : undefined
            const showDay = prev?.d !== e.d
            return (
              <div key={i}>
                {showDay ? (
                  <div
                    className="micro"
                    style={{ color: 'var(--c-text-muted)', margin: '10px 0 8px' }}
                  >
                    {e.d}
                  </div>
                ) : null}
                <div style={{ display: 'flex', gap: 11, padding: '8px 0' }}>
                  <div
                    style={{
                      width: 30,
                      flexShrink: 0,
                      display: 'flex',
                      flexDirection: 'column',
                      alignItems: 'center',
                    }}
                  >
                    <div
                      style={{
                        width: 26,
                        height: 26,
                        borderRadius: 8,
                        background: `${e.c}1A`,
                        color: e.c,
                        display: 'grid',
                        placeItems: 'center',
                      }}
                    >
                      <Icon size={12} />
                    </div>
                    <div
                      style={{
                        flex: 1,
                        width: 1,
                        background: 'var(--c-border)',
                        marginTop: 4,
                      }}
                    />
                  </div>
                  <div style={{ flex: 1, paddingBottom: 8 }}>
                    <div style={{ fontSize: 12.5, lineHeight: 1.35 }}>
                      <strong>{e.who}</strong>{' '}
                      <span style={{ color: 'var(--c-text-muted)' }}>{e.what}</span>
                    </div>
                    <div
                      style={{
                        fontSize: 11,
                        color: 'var(--c-text-muted)',
                        marginTop: 3,
                        fontStyle: 'italic',
                      }}
                    >
                      {e.target}
                    </div>
                  </div>
                  <span
                    style={{
                      fontSize: 10,
                      color: 'var(--c-text-mute2)',
                      fontFamily: 'var(--ff-mono)',
                      whiteSpace: 'nowrap',
                    }}
                  >
                    {e.t}
                  </span>
                </div>
              </div>
            )
          })}
        </div>

        <div style={{ height: 20 }} />
      </div>

      <CNavbar active="moderation" role={uiRole} badge={{}} />
    </CFrame>
  )
}
