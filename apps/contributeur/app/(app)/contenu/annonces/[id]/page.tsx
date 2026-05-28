import Link from 'next/link'
import { Archive, Calendar, Eye, ImageIcon, Megaphone, RefreshCw, Share2 } from 'lucide-react'
import { StatusChip } from '@/components/ui/status-chip'
import { CTopBar } from '@/components/shell/c-top-bar'

export const dynamic = 'force-dynamic'

const ACTIONS = [
  {
    icon: <Eye size={17} />,
    t: "Voir l'aperçu paroissien",
    s: 'Tel que les paroissiens le voient',
  },
  { icon: <Share2 size={17} />, t: 'Partager', s: "Lien direct vers l'annonce" },
  { icon: <ImageIcon size={17} />, t: 'Modifier', s: 'Édition complète' },
  {
    icon: <Calendar size={17} />,
    t: 'Reprogrammer',
    s: 'Date / heure de diffusion',
  },
  {
    icon: <RefreshCw size={17} />,
    t: 'Dupliquer',
    s: 'Créer une copie modifiable',
  },
  {
    icon: <Eye size={17} />,
    t: 'Voir les statistiques',
    s: 'Vues · réactions · partages',
  },
]

export default function AnnonceDetailPage() {
  return (
    <>
      <CTopBar back title="Annonces" />

      {/* Dimmed content behind the action sheet */}
      <main className="contrib-scroll" style={{ paddingBottom: 110, filter: 'brightness(0.6)' }}>
        <div
          style={{
            padding: '10px 14px 8px',
            display: 'flex',
            flexDirection: 'column',
            gap: 8,
          }}
        >
          <div
            className="surface"
            style={{
              padding: 12,
              border: '1px solid var(--c-primary)',
              boxShadow: '0 8px 24px rgba(28,50,45,0.18)',
            }}
          >
            <div style={{ display: 'flex', gap: 10 }}>
              <div
                style={{
                  width: 56,
                  height: 56,
                  borderRadius: 10,
                  background: 'color-mix(in srgb, var(--p-bethleem) 14%, transparent)',
                  display: 'grid',
                  placeItems: 'center',
                  flexShrink: 0,
                }}
              >
                <Megaphone size={20} color="var(--p-bethleem)" />
              </div>
              <div style={{ flex: 1 }}>
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    marginBottom: 4,
                  }}
                >
                  <StatusChip status="published" />
                </div>
                <div style={{ fontSize: 13, fontWeight: 600 }}>Pèlerinage diocésain à Lourdes</div>
                <div
                  style={{
                    fontSize: 10,
                    color: 'var(--c-text-muted)',
                    marginTop: 3,
                  }}
                >
                  P. Olivier · 248 vues · 42 réactions
                </div>
              </div>
            </div>
          </div>
        </div>
      </main>

      {/* Backdrop overlay */}
      <Link
        href="/contenu/annonces"
        aria-label="Fermer"
        style={{
          position: 'fixed',
          inset: 0,
          maxWidth: 480,
          margin: '0 auto',
          background: 'rgba(28,50,45,0.45)',
          zIndex: 25,
        }}
      />

      {/* Action sheet */}
      <div
        style={{
          position: 'fixed',
          left: 0,
          right: 0,
          bottom: 0,
          maxWidth: 480,
          margin: '0 auto',
          background: 'var(--c-surface)',
          borderTopLeftRadius: 24,
          borderTopRightRadius: 24,
          padding: '8px 0 30px',
          zIndex: 30,
          boxShadow: '0 -20px 60px rgba(28,50,45,0.25)',
        }}
      >
        <div
          style={{
            width: 40,
            height: 4,
            background: 'var(--c-border-2)',
            borderRadius: 999,
            margin: '8px auto 16px',
          }}
        />
        <div
          style={{
            padding: '0 22px 14px',
            display: 'flex',
            gap: 12,
            alignItems: 'center',
          }}
        >
          <div
            style={{
              width: 36,
              height: 36,
              borderRadius: 10,
              background: 'color-mix(in srgb, var(--p-bethleem) 14%, transparent)',
              display: 'grid',
              placeItems: 'center',
            }}
          >
            <Megaphone size={16} color="var(--p-bethleem)" />
          </div>
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ fontSize: 13, fontWeight: 600, lineHeight: 1.2 }}>
              Pèlerinage diocésain à Lourdes
            </div>
            <div style={{ fontSize: 10.5, color: 'var(--c-text-muted)' }}>
              Bethléem · publiée il y a 3 h
            </div>
          </div>
        </div>
        <div
          style={{
            height: 1,
            background: 'var(--c-border)',
            margin: '0 0 6px',
          }}
        />

        {ACTIONS.map((a, i) => (
          <div
            key={i}
            style={{
              padding: '12px 22px',
              display: 'flex',
              alignItems: 'center',
              gap: 14,
            }}
          >
            <span
              style={{
                color: 'var(--c-primary)',
                width: 22,
                display: 'grid',
                placeItems: 'center',
              }}
            >
              {a.icon}
            </span>
            <div style={{ flex: 1 }}>
              <div style={{ fontSize: 13.5, fontWeight: 500 }}>{a.t}</div>
              <div style={{ fontSize: 10.5, color: 'var(--c-text-muted)' }}>{a.s}</div>
            </div>
          </div>
        ))}

        <div
          style={{
            height: 1,
            background: 'var(--c-border)',
            margin: '6px 0',
          }}
        />
        <div
          style={{
            padding: '12px 22px',
            display: 'flex',
            alignItems: 'center',
            gap: 14,
            color: 'var(--c-warning)',
          }}
        >
          <Archive size={17} />
          <div>
            <div style={{ fontSize: 13.5, fontWeight: 500 }}>Dé-publier · archiver</div>
            <div style={{ fontSize: 10.5, opacity: 0.7 }}>L&apos;annonce ne sera plus visible</div>
          </div>
        </div>

        <div style={{ padding: '8px 22px 0' }}>
          <Link
            href="/contenu/annonces"
            className="btn btn-secondary btn-block"
            style={{
              height: 44,
              background: 'var(--c-bg-2)',
              border: 'none',
              textDecoration: 'none',
            }}
          >
            Annuler
          </Link>
        </div>
      </div>
    </>
  )
}
