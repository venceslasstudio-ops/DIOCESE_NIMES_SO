import {
  Avatar,
  CFrame,
  CTopBar,
  Field,
  ParishChip,
  SavedBanner,
  StatusBar,
  StickyBar,
} from '@/components/contributeur/primitives'
import { I } from '@/components/contributeur/icons'
import { DemoBanner } from '@/components/contributeur/demo-banner'

import { requireContributorAccess } from '@/lib/contributeur/require-access'

export const dynamic = 'force-dynamic'

export const metadata = { title: 'Profil · édition' }

export default async function MemberEditPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>
  searchParams: Promise<{ role?: string }>
}) {
  const { id } = await params
  const { role } = await searchParams
  const { uiRole } = await requireContributorAccess(role, {
    roles: ['super', 'pretre', 'contributeur'],
    nextPath: `/c/equipe/${id}`,
  })
  return (
    <CFrame>
      <StatusBar />
      <CTopBar
        role={uiRole}
        back="/c/equipe"
        title="Profil · édition"
        subtitle="Anne Cardes"
        action={<SavedBanner text="Sauvegardé · 4 s" />}
      />

      <div className="c-scroll" style={{ paddingBottom: 110 }}>
        <DemoBanner />
        <div style={{ padding: '0 16px 0', textAlign: 'center' }}>
          <div style={{ position: 'relative', display: 'inline-block' }}>
            <Avatar name="Anne Cardes" size={88} color="var(--p-nde)" />
            <button
              type="button"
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
              <I.image size={13} />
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
            <input className="input" defaultValue="Anne Cardes" />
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
              <span style={{ fontSize: 13 }}>Catéchèse · primaire & première communion</span>
              <I.chevronRight size={14} color="var(--c-text-muted)" />
            </div>
          </Field>

          <Field label="Paroisses affectées" required>
            <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
              <ParishChip slug="bethleem" small />
              <ParishChip slug="nde-short" small />
              <span className="chip outline" style={{ fontSize: 9.5 }}>
                + Ajouter
              </span>
            </div>
          </Field>

          <Field label="Mission · activités">
            <textarea
              className="textarea"
              style={{ minHeight: 70 }}
              defaultValue="Caté primaire CM1-CM2, préparation à la première communion, formation des animateurs. Lien avec les écoles catholiques du secteur."
            />
          </Field>

          <Field label="Bio courte" hint="Visible aux paroissiens">
            <textarea
              className="textarea"
              style={{ minHeight: 60 }}
              defaultValue="Mère de 3 enfants, professeur des écoles à la retraite. Bénévole à la paroisse depuis 2014."
            />
          </Field>

          <div className="micro" style={{ color: 'var(--c-text-muted)', padding: '10px 0 8px' }}>
            Coordonnées
          </div>
          <Field label="E-mail" required>
            <input className="input" defaultValue="anne.cardes@nimes-sud.catholique.fr" />
          </Field>
          <Field label="Téléphone" hint="Pour l'équipe uniquement">
            <input className="input" defaultValue="06 12 34 56 78" />
          </Field>

          <div className="micro" style={{ color: 'var(--c-text-muted)', padding: '10px 0 8px' }}>
            Visibilité
          </div>
          {[
            {
              t: "Afficher dans l'app paroissien",
              s: 'Page « Équipe » publique',
              on: true,
            },
            {
              t: "Afficher l'email public",
              s: 'Pour les demandes paroissiens',
              on: true,
            },
            {
              t: 'Afficher le téléphone public',
              s: 'Désactivé par défaut',
              on: false,
            },
          ].map((row, i) => (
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
                <div style={{ fontSize: 13, fontWeight: 500 }}>{row.t}</div>
                <div style={{ fontSize: 10.5, color: 'var(--c-text-muted)', marginTop: 2 }}>
                  {row.s}
                </div>
              </div>
              <div className={`toggle ${row.on ? 'on' : ''}`}>
                <div className="knob" />
              </div>
            </div>
          ))}

          <div style={{ padding: '20px 0 0' }}>
            <button
              type="button"
              className="btn btn-ghost btn-block"
              style={{
                color: 'var(--c-warning)',
                border: '1px solid var(--c-warning)',
                background: 'transparent',
              }}
            >
              <I.ban size={14} /> Suspendre ce membre
            </button>
          </div>
        </div>
      </div>

      <StickyBar
        left={
          <button type="button" className="btn btn-secondary" style={{ padding: '0 16px' }}>
            Annuler
          </button>
        }
        right={
          <button type="submit" className="btn btn-primary" style={{ flex: 1 }}>
            Enregistrer
          </button>
        }
      />
    </CFrame>
  )
}
