import { notFound } from 'next/navigation'
import { Ban, ChevronRight, ImageIcon } from 'lucide-react'
import { Avatar } from '@/components/ui/avatar'
import { Field } from '@/components/ui/field'
import { ParishChip } from '@/components/ui/parish-chip'
import { SavedBanner } from '@/components/ui/saved-banner'
import { Toggle } from '@/components/ui/toggle'
import { StickyBar } from '@/components/shell/c-section'
import { CTopBar } from '@/components/shell/c-top-bar'
import { getEquipeMemberById } from '@/lib/data/get-equipe'
import { PARISHES } from '@/lib/constants/parishes'

export const dynamic = 'force-dynamic'

export default async function MemberEditPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const numericId = parseInt(id, 10)
  if (Number.isNaN(numericId)) notFound()
  const member = await getEquipeMemberById(numericId)
  if (!member) notFound()

  const visibility = [
    {
      t: "Afficher dans l'app paroissien",
      s: 'Page « Équipe » publique',
      on: member.publicProfile,
    },
    {
      t: "Afficher l'email public",
      s: 'Pour les demandes paroissiens',
      on: member.publicProfile && !!member.email,
    },
    { t: 'Afficher le téléphone public', s: 'Désactivé par défaut', on: false },
  ]
  return (
    <>
      <CTopBar
        back
        title="Profil — édition"
        subtitle={member.nom}
        action={member.verifie ? <SavedBanner text="Compte vérifié" /> : undefined}
      />

      <main className="contrib-scroll has-sticky">
        <div style={{ padding: '0 16px 0', textAlign: 'center' }}>
          <div style={{ position: 'relative', display: 'inline-block' }}>
            <Avatar
              name={member.nom}
              size={88}
              color={member.paroisseSlug ? PARISHES[member.paroisseSlug].couleur : undefined}
              src={member.photoUrl ?? undefined}
            />
            <button
              aria-label="Changer la photo"
              style={{
                position: 'absolute',
                bottom: 0,
                right: 0,
                width: 28,
                height: 28,
                borderRadius: 999,
                background: 'var(--c-primary)',
                color: '#F4EFE7',
                border: '2px solid var(--c-bg)',
                display: 'grid',
                placeItems: 'center',
              }}
            >
              <ImageIcon size={13} />
            </button>
          </div>
          <div
            style={{
              marginTop: 10,
              fontSize: 11,
              color: 'var(--c-primary)',
              textDecoration: 'underline',
            }}
          >
            Changer la photo
          </div>
        </div>

        <div style={{ padding: '20px 16px 0' }}>
          <Field label="Nom complet" required>
            <input className="input" defaultValue={member.nom} />
          </Field>

          <Field label="Rôle pastoral" required>
            <div
              className="input"
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
              }}
            >
              <span style={{ fontSize: 13 }}>
                {member.jobTitle ?? member.categoriePastorale ?? 'À définir'}
              </span>
              <ChevronRight size={14} color="var(--c-text-muted)" />
            </div>
          </Field>

          <Field label="Paroisses affectées" required>
            <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
              {member.paroissesAffichage.length > 0 ? (
                member.paroissesAffichage.map((p) => (
                  <ParishChip key={p.slug} slug={p.slug} small short />
                ))
              ) : member.paroisseSlug ? (
                <ParishChip slug={member.paroisseSlug} small short />
              ) : (
                <span style={{ fontSize: 11, color: 'var(--c-text-muted)' }}>
                  Aucune affectation
                </span>
              )}
              <span className="chip outline" style={{ fontSize: 9.5 }}>
                + Ajouter
              </span>
            </div>
          </Field>

          {member.bio && (
            <Field label="Bio courte" hint="Visible aux paroissiens">
              <textarea className="textarea" style={{ minHeight: 60 }} defaultValue={member.bio} />
            </Field>
          )}

          <div className="micro" style={{ color: 'var(--c-text-muted)', padding: '10px 0 8px' }}>
            Coordonnées
          </div>
          <Field label="E-mail" required>
            <input className="input" defaultValue={member.email ?? ''} />
          </Field>

          <div className="micro" style={{ color: 'var(--c-text-muted)', padding: '10px 0 8px' }}>
            Visibilité
          </div>
          {visibility.map((v, i) => (
            <div
              key={i}
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                padding: '12px 14px',
                background: 'var(--c-surface)',
                border: '1px solid var(--c-border)',
                borderRadius: 12,
                marginBottom: 8,
              }}
            >
              <div>
                <div style={{ fontSize: 13, fontWeight: 500 }}>{v.t}</div>
                <div style={{ fontSize: 10.5, color: 'var(--c-text-muted)', marginTop: 2 }}>
                  {v.s}
                </div>
              </div>
              <Toggle on={v.on} />
            </div>
          ))}

          {member.suspendedUntil && (
            <div
              style={{
                marginTop: 16,
                padding: 12,
                background: 'var(--c-warning-bg)',
                borderRadius: 10,
                fontSize: 12,
                color: 'var(--c-warning)',
              }}
            >
              Suspendu jusqu&apos;au {new Date(member.suspendedUntil).toLocaleDateString('fr-FR')}
            </div>
          )}

          <div style={{ padding: '20px 0 0' }}>
            <button
              className="btn btn-ghost btn-block"
              style={{
                color: 'var(--c-warning)',
                border: '1px solid var(--c-warning)',
                background: 'transparent',
              }}
            >
              <Ban size={14} />{' '}
              {member.suspendedUntil ? 'Lever la suspension' : 'Suspendre ce membre'}
            </button>
          </div>
        </div>
      </main>

      <StickyBar
        left={
          <button className="btn btn-secondary" style={{ padding: '0 16px' }}>
            Annuler
          </button>
        }
        right={
          <button className="btn btn-primary" style={{ flex: 1 }}>
            Enregistrer
          </button>
        }
      />
    </>
  )
}
