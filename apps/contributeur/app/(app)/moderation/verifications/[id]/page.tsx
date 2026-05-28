import { BadgeCheck, Eye } from 'lucide-react'
import { Avatar } from '@/components/ui/avatar'
import { ParishChip } from '@/components/ui/parish-chip'
import { StickyBar } from '@/components/shell/c-section'
import { CTopBar } from '@/components/shell/c-top-bar'
import { getEquipe } from '@/lib/data/get-equipe'
import { PARISHES } from '@/lib/constants/parishes'

import { verifyUserAction } from './actions'

export const dynamic = 'force-dynamic'

export default async function VerificationPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>
}) {
  const sp = await searchParams
  const errorParam = typeof sp.error === 'string' ? sp.error : null
  const members = await getEquipe({ includeArchived: true })
  const pending = members.filter((m) => !m.verifie && !m.archived)
  const u = pending[0]
  if (!u) {
    return (
      <>
        <CTopBar back title="Demande vérification" subtitle="0 en attente" />
        <main className="contrib-scroll">
          <div
            className="surface"
            style={{
              margin: '20px 14px',
              padding: 30,
              textAlign: 'center',
              fontSize: 13,
              color: 'var(--c-text-muted)',
            }}
          >
            Aucune demande de vérification en attente. Bonne journée !
          </div>
        </main>
      </>
    )
  }
  const fields = [
    { l: 'Nom complet', v: u.nom },
    { l: 'Paroisse', v: u.paroisseNom ?? '—' },
    { l: 'Fonction', v: u.jobTitle ?? '—' },
    { l: 'Catégorie', v: u.categoriePastorale ?? '—' },
    { l: 'E-mail', v: u.email ?? '—' },
  ]
  return (
    <>
      <CTopBar
        back
        title="Demande vérification"
        subtitle={`${String(pending.length)} en attente`}
      />

      <main className="contrib-scroll has-sticky">
        <div style={{ padding: '4px 16px 14px' }}>
          {errorParam && (
            <div
              className="surface"
              style={{
                marginBottom: 10,
                padding: 12,
                borderLeft: '3px solid var(--c-warning)',
                background: 'var(--c-warning-bg)',
                fontSize: 12,
                color: 'var(--c-warning)',
              }}
              role="alert"
            >
              {errorParam}
            </div>
          )}
          <div
            style={{
              background: 'var(--c-surface)',
              border: '1px solid var(--c-border)',
              borderRadius: 16,
              padding: 18,
              textAlign: 'center',
            }}
          >
            <Avatar
              name={u.nom}
              size={72}
              src={u.photoUrl ?? undefined}
              color={u.paroisseSlug ? PARISHES[u.paroisseSlug].couleur : undefined}
            />
            <div
              style={{
                fontFamily: 'var(--ff-display)',
                fontSize: 20,
                fontWeight: 500,
                marginTop: 12,
              }}
            >
              {u.nom}
            </div>
            <div style={{ fontSize: 11, color: 'var(--c-text-muted)', marginTop: 4 }}>
              {u.email ?? '—'}
            </div>
            <div
              style={{
                display: 'flex',
                justifyContent: 'center',
                gap: 6,
                marginTop: 10,
              }}
            >
              {u.paroisseSlug && <ParishChip slug={u.paroisseSlug} small short />}
            </div>
          </div>

          <div style={{ marginTop: 16 }}>
            <div className="micro" style={{ color: 'var(--c-text-muted)', marginBottom: 8 }}>
              Informations déclarées
            </div>
            <div className="surface" style={{ padding: '0 14px' }}>
              {fields.map((f, i) => (
                <div
                  key={i}
                  style={{
                    display: 'flex',
                    padding: '11px 0',
                    borderBottom: i < fields.length - 1 ? '1px solid var(--c-border)' : 'none',
                    justifyContent: 'space-between',
                  }}
                >
                  <span style={{ fontSize: 11, color: 'var(--c-text-muted)' }}>{f.l}</span>
                  <span
                    style={{
                      fontSize: 12,
                      fontWeight: 500,
                      textAlign: 'right',
                      maxWidth: 200,
                    }}
                  >
                    {f.v}
                  </span>
                </div>
              ))}
            </div>
          </div>

          <div
            className="surface-sage"
            style={{ padding: 12, display: 'flex', gap: 10, marginTop: 16 }}
          >
            <BadgeCheck size={15} color="var(--c-primary)" />
            <div>
              <div
                style={{
                  fontSize: 11,
                  fontWeight: 600,
                  color: 'var(--c-primary)',
                  marginBottom: 3,
                }}
              >
                Vérifications automatiques
              </div>
              <div style={{ fontSize: 10.5, color: 'var(--c-secondary)', lineHeight: 1.45 }}>
                E-mail confirmé · Compte rattaché à une paroisse. Pièces justificatives à venir en
                Phase 3b-3.
              </div>
            </div>
          </div>

          <button
            className="btn btn-secondary"
            style={{ marginTop: 12, height: 34, fontSize: 11, width: '100%' }}
          >
            <Eye size={13} /> Voir l&apos;historique d&apos;activité
          </button>
        </div>
      </main>

      <StickyBar
        left={
          <form action={verifyUserAction}>
            <input type="hidden" name="userId" value={u.id} />
            <input type="hidden" name="decision" value="reject" />
            <button
              type="submit"
              className="btn"
              style={{
                padding: '0 16px',
                background: 'transparent',
                color: 'var(--c-warning)',
                border: '1px solid var(--c-warning)',
              }}
            >
              Refuser
            </button>
          </form>
        }
        right={
          <form action={verifyUserAction} style={{ flex: 1, display: 'flex' }}>
            <input type="hidden" name="userId" value={u.id} />
            <input type="hidden" name="decision" value="verify" />
            <button type="submit" className="btn btn-primary" style={{ flex: 1 }}>
              Vérifier ✓
            </button>
          </form>
        }
      />
    </>
  )
}
