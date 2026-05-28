import Link from 'next/link'
import { Bell, Bold, Calendar, ImageIcon, Italic, Link2, List, Upload, X } from 'lucide-react'
import { Field } from '@/components/ui/field'
import { SavedBanner } from '@/components/ui/saved-banner'
import { StickyBar } from '@/components/shell/c-section'

export const dynamic = 'force-dynamic'

export default function AnnonceCreatePage() {
  return (
    <>
      {/* Custom top bar */}
      <div
        style={{
          padding: '8px 14px 8px',
          display: 'flex',
          alignItems: 'center',
          gap: 10,
        }}
      >
        <Link
          href="/contenu/annonces"
          aria-label="Fermer"
          style={{
            width: 36,
            height: 36,
            borderRadius: 12,
            background: 'var(--c-surface)',
            border: '1px solid var(--c-border)',
            display: 'grid',
            placeItems: 'center',
            color: 'var(--c-primary)',
            flexShrink: 0,
          }}
        >
          <X size={18} />
        </Link>
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ fontFamily: 'var(--ff-display)', fontSize: 16, fontWeight: 500 }}>
            Nouvelle annonce
          </div>
          <SavedBanner text="Brouillon enregistré · 8 s" />
        </div>
        <div style={{ display: 'flex', gap: 4 }}>
          <button
            style={{
              height: 28,
              padding: '0 10px',
              borderRadius: 999,
              background: 'var(--c-bg-2)',
              border: 'none',
              fontSize: 10.5,
              fontWeight: 600,
              color: 'var(--c-text)',
            }}
          >
            Édition
          </button>
          <button
            style={{
              height: 28,
              padding: '0 10px',
              borderRadius: 999,
              background: 'transparent',
              border: 'none',
              fontSize: 10.5,
              fontWeight: 500,
              color: 'var(--c-text-muted)',
            }}
          >
            Aperçu
          </button>
        </div>
      </div>

      <main className="contrib-scroll" style={{ paddingBottom: 110 }}>
        <div style={{ padding: '4px 16px 6px' }}>
          <Field label="Titre" required hint="50 car. max recommandé">
            <input
              className="input"
              style={{
                height: 52,
                fontFamily: 'var(--ff-display)',
                fontSize: 17,
                fontWeight: 500,
                borderRadius: 12,
              }}
              defaultValue="Veillée de Pentecôte — soirée œcuménique"
            />
          </Field>

          <Field label="Image de couverture" hint="Optionnel">
            <div
              style={{
                height: 130,
                borderRadius: 12,
                background:
                  'repeating-linear-gradient(135deg, var(--c-bg-2), var(--c-bg-2) 8px, var(--c-surface-3) 8px, var(--c-surface-3) 16px)',
                border: '1px dashed var(--c-border-2)',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 6,
                color: 'var(--c-text-muted)',
              }}
            >
              <Upload size={20} />
              <span style={{ fontSize: 11.5, fontWeight: 500 }}>
                Glissez une image ou prenez une photo
              </span>
              <span style={{ fontSize: 10, fontFamily: 'var(--ff-mono)' }}>JPG · PNG · ≤ 4 MB</span>
            </div>
          </Field>

          <Field label="Contenu">
            <div
              style={{
                borderRadius: 12,
                border: '1px solid var(--c-border-2)',
                background: 'var(--c-surface)',
              }}
            >
              <div
                style={{
                  display: 'flex',
                  gap: 2,
                  padding: '6px 8px',
                  borderBottom: '1px solid var(--c-border)',
                }}
              >
                {[
                  <Bold key="b" size={14} />,
                  <Italic key="i" size={14} />,
                  <span key="h" style={{ fontWeight: 700, fontSize: 12 }}>
                    H₂
                  </span>,
                  <List key="l" size={14} />,
                  <Link2 key="ln" size={14} />,
                  <ImageIcon key="img" size={14} />,
                ].map((b, i) => (
                  <button
                    key={i}
                    style={{
                      width: 30,
                      height: 28,
                      border: 'none',
                      borderRadius: 6,
                      background: 'transparent',
                      color: 'var(--c-text)',
                      fontSize: 12,
                      fontWeight: 600,
                      display: 'grid',
                      placeItems: 'center',
                      cursor: 'pointer',
                    }}
                  >
                    {b}
                  </button>
                ))}
              </div>
              <div
                style={{
                  padding: 14,
                  minHeight: 130,
                  fontSize: 13.5,
                  lineHeight: 1.55,
                  color: 'var(--c-text)',
                }}
              >
                <span>Chers paroissiens, je vous invite à la </span>
                <strong>veillée de Pentecôte</strong>
                <span>
                  {' '}
                  de cette année, organisée en partenariat avec les communautés protestantes et
                  orthodoxes de Nîmes.
                </span>
                <br />
                <br />
                <span style={{ color: 'var(--c-text-mute2)' }}>
                  Rendez-vous samedi à 20h30 à l&apos;église…
                </span>
              </div>
            </div>
          </Field>

          <Field label="Paroisse(s) concernée(s)" required>
            <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
              <span className="chip dark">
                <span
                  style={{
                    width: 6,
                    height: 6,
                    borderRadius: 999,
                    background: 'var(--p-bethleem)',
                  }}
                />{' '}
                Bethléem ×
              </span>
              <span className="chip outline">+ Ajouter une paroisse</span>
            </div>
          </Field>

          <Field label="Type" required>
            <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
              {['Info', 'Urgent', 'Messe', 'Événement'].map((t) => (
                <span key={t} className={t === 'Événement' ? 'chip dark' : 'chip outline'}>
                  {t}
                </span>
              ))}
            </div>
          </Field>

          <Field label="Date d'expiration" hint="Auto-archivage">
            <div className="input" style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <Calendar size={14} color="var(--c-primary)" />
              <span style={{ fontSize: 13 }}>19 mai 2026 (lendemain de l&apos;événement)</span>
            </div>
          </Field>

          <Field label="Programmation" hint="Optionnel">
            <div style={{ display: 'flex', gap: 8 }}>
              <span className="chip dark">Publier maintenant</span>
              <span className="chip outline">Programmer →</span>
            </div>
          </Field>

          <div
            className="surface-sage"
            style={{
              padding: 12,
              marginTop: 8,
              display: 'flex',
              gap: 10,
              alignItems: 'flex-start',
            }}
          >
            <Bell size={14} color="var(--c-primary)" />
            <div
              style={{
                fontSize: 11,
                color: 'var(--c-secondary)',
                lineHeight: 1.45,
              }}
            >
              <strong style={{ color: 'var(--c-primary)' }}>Notifications push</strong>
              {' · '}312 paroissiens de Bethléem recevront cette annonce. Une confirmation vous sera
              demandée avant publication.
            </div>
          </div>
        </div>
      </main>

      <StickyBar
        left={
          <button className="btn btn-secondary" style={{ padding: '0 16px' }}>
            Brouillon
          </button>
        }
        right={
          <button className="btn btn-primary" style={{ flex: 1 }}>
            Annoncer aux paroissiens →
          </button>
        }
      />
    </>
  )
}
