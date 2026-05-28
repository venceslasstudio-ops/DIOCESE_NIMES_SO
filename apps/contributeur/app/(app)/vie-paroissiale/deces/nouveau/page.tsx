import Link from 'next/link'
import {
  Calendar,
  Church,
  Cross,
  Droplet,
  Flame,
  Heart,
  ImageIcon,
  Lock,
  Mail,
  X,
} from 'lucide-react'
import { Field } from '@/components/ui/field'
import { Toggle } from '@/components/ui/toggle'
import { StickyBar } from '@/components/shell/c-section'

export const dynamic = 'force-dynamic'

const TABS = [
  { icon: <Cross size={12} />, t: 'Décès', on: true },
  { icon: <Heart size={12} />, t: 'Mariage' },
  { icon: <Droplet size={12} />, t: 'Baptême' },
  { icon: <Flame size={12} />, t: 'Confirm.' },
]

export default function DecesCreatePage() {
  return (
    <>
      <div
        style={{
          padding: '8px 14px 8px',
          display: 'flex',
          alignItems: 'center',
          gap: 10,
        }}
      >
        <Link
          href="/vie-paroissiale/deces"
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
            Annonce de décès
          </div>
          <div
            style={{
              fontSize: 10.5,
              color: 'var(--c-text-muted)',
              marginTop: 1,
            }}
          >
            Discret · familles avant publication
          </div>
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
        <div style={{ padding: '4px 16px' }}>
          <div
            style={{
              display: 'flex',
              gap: 4,
              marginBottom: 16,
              padding: 4,
              background: 'var(--c-bg-2)',
              borderRadius: 999,
            }}
          >
            {TABS.map((tb, i) => (
              <button
                key={i}
                style={{
                  flex: 1,
                  height: 32,
                  borderRadius: 999,
                  border: 'none',
                  background: tb.on ? 'var(--c-surface)' : 'transparent',
                  color: tb.on ? 'var(--c-primary)' : 'var(--c-text-muted)',
                  fontSize: 11,
                  fontWeight: tb.on ? 600 : 500,
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 4,
                  boxShadow: tb.on ? 'var(--sh-1)' : 'none',
                }}
              >
                {tb.icon} {tb.t}
              </button>
            ))}
          </div>

          <div
            className="surface-cream"
            style={{
              padding: 12,
              display: 'flex',
              gap: 10,
              marginBottom: 14,
              alignItems: 'flex-start',
            }}
          >
            <Lock size={14} color="var(--c-primary)" />
            <div style={{ fontSize: 11, color: 'var(--c-secondary)', lineHeight: 1.5 }}>
              <strong style={{ color: 'var(--c-primary)' }}>Mode famille</strong> · cette annonce
              sera d&apos;abord envoyée à la famille pour relecture, puis publiée 24 h après votre
              dernière édition. Vous pouvez désactiver ce délai.
            </div>
          </div>

          <Field label="Nom complet du défunt" required>
            <input
              className="input"
              style={{
                fontFamily: 'var(--ff-display)',
                fontSize: 17,
                fontWeight: 500,
              }}
              defaultValue="Jeanne Marguerite Boyer"
            />
          </Field>

          <div style={{ display: 'flex', gap: 10 }}>
            <div style={{ flex: 1 }}>
              <Field label="Né(e) le" required>
                <input className="input" defaultValue="12 mars 1934" />
              </Field>
            </div>
            <div style={{ flex: 1 }}>
              <Field label="Décédé(e) le" required>
                <input className="input" defaultValue="13 mai 2026" />
              </Field>
            </div>
          </div>

          <Field label="Photo" hint="Optionnel · accord famille">
            <div
              style={{
                height: 130,
                borderRadius: 12,
                background: 'var(--c-surface-2)',
                backgroundImage:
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
              <ImageIcon size={20} />
              <span style={{ fontSize: 11.5, fontWeight: 500 }}>Photo de Jeanne</span>
              <span style={{ fontSize: 10, fontFamily: 'var(--ff-mono)' }}>JPG · PNG</span>
            </div>
          </Field>

          <div className="micro" style={{ color: 'var(--c-text-muted)', margin: '14px 0 8px' }}>
            Obsèques
          </div>

          <Field label="Date · heure" required>
            <div className="input" style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <Calendar size={14} color="var(--c-primary)" />
              <span style={{ fontSize: 13 }}>Vendredi 17 mai 2026 — 14:30</span>
            </div>
          </Field>

          <Field label="Lieu" required>
            <div className="input" style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <Church size={14} color="var(--c-primary)" />
              <span style={{ fontSize: 13 }}>Église Saint-Pierre — Nîmes</span>
            </div>
          </Field>

          <Field label="Hommage" hint="Quelques mots de la famille ou du curé">
            <textarea
              className="textarea"
              style={{ minHeight: 100 }}
              defaultValue="Catéchiste pendant 40 ans à Saint-Pierre, Jeanne a accompagné des générations d'enfants vers la première communion. Elle laisse derrière elle son mari Jacques, ses 4 enfants et ses 11 petits-enfants…"
            />
          </Field>

          <div className="micro" style={{ color: 'var(--c-text-muted)', margin: '14px 0 8px' }}>
            Famille
          </div>

          <Field label="Contact famille" hint="Pour les condoléances">
            <input className="input" defaultValue="Catherine Boyer · 06 23 45 67 89" />
          </Field>

          <div
            className="surface"
            style={{ padding: 12, display: 'flex', alignItems: 'center', gap: 10 }}
          >
            <div
              style={{
                width: 32,
                height: 32,
                borderRadius: 999,
                background: 'var(--c-sage-soft)',
                color: 'var(--c-primary)',
                display: 'grid',
                placeItems: 'center',
              }}
            >
              <Mail size={14} />
            </div>
            <div style={{ flex: 1 }}>
              <div style={{ fontSize: 12, fontWeight: 600 }}>
                Contacter la famille avant publication
              </div>
              <div
                style={{
                  fontSize: 10.5,
                  color: 'var(--c-text-muted)',
                  marginTop: 2,
                }}
              >
                Envoyer un brouillon par mail pour relecture
              </div>
            </div>
            <Toggle on />
          </div>
        </div>
      </main>

      <StickyBar
        left={
          <button className="btn btn-secondary" style={{ padding: '0 14px' }}>
            Brouillon
          </button>
        }
        right={
          <button className="btn btn-primary" style={{ flex: 1 }}>
            <Mail size={14} /> Envoyer à la famille
          </button>
        }
      />
    </>
  )
}
