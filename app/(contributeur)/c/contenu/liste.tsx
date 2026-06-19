import Link from 'next/link'

import { I, type IconName } from '@/components/contributeur/icons'
import { ParishChip, StatusChip } from '@/components/contributeur/primitives'
import {
  buildContenuHref,
  parishChipSlug,
  TYPE_CONFIG,
  type ContenuItem,
  type ContenuType,
  type StatutFilter,
} from '@/lib/contributeur/contenu-config'
import { formatRelativeTime } from '@/lib/utils/format-relative-time'
import { ContenuRowMenu } from './row-menu'

// ─────────────────────────────────────────────────────────────
// Card
// ─────────────────────────────────────────────────────────────
/** « jeudi 18 juin à 09:00 » — date de publication programmée. */
function formatScheduledAt(iso: string): string {
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return ''
  const date = new Intl.DateTimeFormat('fr-FR', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  }).format(d)
  const time = new Intl.DateTimeFormat('fr-FR', { hour: '2-digit', minute: '2-digit' }).format(d)
  return `${date} à ${time}`
}

function ContenuCard({ item }: { item: ContenuItem }) {
  const cfg = TYPE_CONFIG[item.type]
  const Icon = I[item.icon]
  const firstParoisse = item.paroisses.length === 1 ? item.paroisses[0] : undefined
  const chipSlug = firstParoisse ? parishChipSlug(firstParoisse.slug) : null

  return (
    <div
      className="surface tap"
      style={{
        position: 'relative',
        display: 'flex',
        gap: 12,
        padding: 12,
        alignItems: 'flex-start',
      }}
    >
      {/* Overlay cliquable plein-carte (le menu kebab passe au-dessus) */}
      <Link
        href={item.href}
        aria-label={`${cfg.singulier} : ${item.titre}`}
        style={{ position: 'absolute', inset: 0, zIndex: 0, borderRadius: 'inherit' }}
      />
      <span
        className="tile-icon"
        style={{
          background: cfg.tileBg,
          color: cfg.tileColor,
          position: 'relative',
          zIndex: 1,
          pointerEvents: 'none',
        }}
      >
        <Icon size={18} />
      </span>
      <span
        style={{
          flex: 1,
          minWidth: 0,
          display: 'flex',
          flexDirection: 'column',
          gap: 6,
          position: 'relative',
          zIndex: 1,
          pointerEvents: 'none',
        }}
      >
        <span
          style={{
            fontSize: 13.5,
            fontWeight: 600,
            lineHeight: 1.3,
            display: 'block',
            overflow: 'hidden',
            textOverflow: 'ellipsis',
            whiteSpace: 'nowrap',
          }}
        >
          {item.titre}
        </span>
        <span style={{ display: 'flex', gap: 6, alignItems: 'center', flexWrap: 'wrap' }}>
          <StatusChip status={item.status} />
          {chipSlug ? (
            <ParishChip slug={chipSlug} small />
          ) : item.paroisses.length > 1 ? (
            <span style={{ fontSize: 10, color: 'var(--c-text-muted)' }}>
              {item.paroisses.length} paroisses
            </span>
          ) : firstParoisse ? (
            <span style={{ fontSize: 10, color: 'var(--c-text-muted)' }}>{firstParoisse.nom}</span>
          ) : null}
          <span style={{ fontSize: 10, color: 'var(--c-text-muted)' }}>
            {item.byline ? `${item.byline} · ` : ''}
            {formatRelativeTime(item.updatedAt)}
          </span>
        </span>
        {item.scheduledAt ? (
          <span
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 5,
              fontSize: 10.5,
              color: 'var(--c-text-muted)',
            }}
          >
            <I.clock size={11} aria-hidden="true" />
            Publication le {formatScheduledAt(item.scheduledAt)}
          </span>
        ) : null}
        {item.note ? (
          <span style={{ fontSize: 10.5, color: 'var(--c-warning)', fontStyle: 'italic' }}>
            « {item.note} »
          </span>
        ) : null}
      </span>
      <span style={{ position: 'relative', zIndex: 2, marginTop: 2 }}>
        <ContenuRowMenu
          type={item.type}
          id={item.id}
          status={item.status}
          href={item.href}
          titre={item.titre}
        />
      </span>
    </div>
  )
}

// ─────────────────────────────────────────────────────────────
// Empty state (B9 : obligatoire par filtre)
// ─────────────────────────────────────────────────────────────
interface EmptyConfig {
  icon: IconName
  title: string
  body: string
  cta?: { label: string; href: string }
}

function emptyConfig(
  type: ContenuType | 'tous',
  statut: StatutFilter,
  q: string,
  moderationVisible: boolean,
  clearHref: string,
): EmptyConfig {
  if (q) {
    return {
      icon: 'search',
      title: `Aucun résultat pour « ${q} »`,
      body: 'Vérifiez l’orthographe ou essayez un titre plus court.',
      cta: { label: 'Effacer la recherche', href: clearHref },
    }
  }
  if (statut === 'scheduled') {
    return {
      icon: 'clock',
      title: 'Aucune publication programmée',
      body: 'Depuis le composer, le bouton « Programmer » permet de choisir la date et l’heure de parution d’une annonce ou d’un événement.',
      cta: { label: 'Publier', href: '/c/publier' },
    }
  }
  if (statut === 'rejected') {
    return moderationVisible
      ? {
          icon: 'check',
          title: 'Aucun contenu refusé',
          body: 'Tout ce qui a été relu a été accepté. Rien ne vous attend ici.',
        }
      : {
          icon: 'info',
          title: 'Rien à afficher ici',
          body: 'Un contenu refusé vous revient en brouillon. Retrouvez-le dans vos brouillons pour le corriger et le renvoyer.',
          cta: { label: 'Voir mes brouillons', href: clearHref },
        }
  }
  if (statut === 'draft') {
    return {
      icon: 'doc',
      title: 'Aucun brouillon',
      body: 'Tout votre contenu est publié ou en relecture. Vous pouvez préparer une nouvelle publication quand vous le souhaitez.',
      cta: { label: 'Publier', href: '/c/publier' },
    }
  }
  if (statut === 'review') {
    return {
      icon: 'eye',
      title: 'Rien en révision',
      body: 'Aucun contenu n’attend de relecture pour le moment.',
    }
  }
  if (type !== 'tous') {
    const cfg = TYPE_CONFIG[type]
    return {
      icon: cfg.icon,
      title: `Aucune publication de type ${cfg.singulier}`,
      body: `Vous n’avez pas encore publié ${cfg.unSingulier}. Lancez-vous, cela ne prend que quelques minutes.`,
      cta: { label: 'Publier', href: `/c/publier?type=${type}` },
    }
  }
  return {
    icon: 'sparkles',
    title: 'Votre bibliothèque est vide',
    body: 'Tout ce que vous publiez (annonces, événements, homélies, missions, groupes, vie de paroisse) apparaîtra ici.',
    cta: { label: 'Publier', href: '/c/publier' },
  }
}

function EmptyState(props: EmptyConfig) {
  const Icon = I[props.icon]
  return (
    <div
      className="surface-cream"
      style={{
        margin: '8px 14px',
        padding: '32px 20px',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        textAlign: 'center',
        gap: 10,
      }}
    >
      <span
        className="tile-icon"
        style={{ width: 48, height: 48, background: 'var(--c-bg-2)', color: 'var(--c-text-muted)' }}
      >
        <Icon size={22} />
      </span>
      <p style={{ margin: 0, fontSize: 14.5, fontWeight: 600 }}>{props.title}</p>
      <p
        style={{
          margin: 0,
          fontSize: 12.5,
          lineHeight: 1.5,
          color: 'var(--c-text-muted)',
          maxWidth: 300,
        }}
      >
        {props.body}
      </p>
      {props.cta ? (
        <Link
          href={props.cta.href}
          className="btn btn-primary"
          style={{ height: 40, marginTop: 6, fontSize: 13 }}
        >
          {props.cta.label}
        </Link>
      ) : null}
    </div>
  )
}

// ─────────────────────────────────────────────────────────────
// Liste
// ─────────────────────────────────────────────────────────────
interface ListeProps {
  items: ContenuItem[]
  total: number
  hasMore: boolean
  /** Curseur updatedAt du dernier item — passé à « Voir la suite ». */
  nextCursor: string | null
  type: ContenuType | 'tous'
  statut: StatutFilter
  q: string
  moderationVisible: boolean
  demoRole?: string
}

export function ContenuListe(props: ListeProps) {
  const { items, total, hasMore, nextCursor, type, statut, q, demoRole } = props

  if (items.length === 0) {
    const clearHref = buildContenuHref({ type, role: demoRole })
    return <EmptyState {...emptyConfig(type, statut, q, props.moderationVisible, clearHref)} />
  }

  return (
    <>
      <p
        style={{ padding: '10px 14px 0', margin: 0, fontSize: 11, color: 'var(--c-text-muted)' }}
        aria-live="polite"
      >
        {total} {total > 1 ? 'résultats' : 'résultat'}
        {q ? ` pour « ${q} »` : ''}
      </p>
      <div style={{ padding: '10px 14px 8px', display: 'flex', flexDirection: 'column', gap: 8 }}>
        {items.map((item) => (
          <ContenuCard key={`${item.type}-${String(item.id)}`} item={item} />
        ))}
      </div>
      {hasMore && nextCursor ? (
        <div style={{ padding: '0 14px 8px' }}>
          <Link
            href={buildContenuHref({ type, statut, q, cursor: nextCursor, role: demoRole })}
            className="btn btn-secondary btn-block"
            style={{ height: 44, fontSize: 13 }}
          >
            Voir la suite
          </Link>
        </div>
      ) : null}
    </>
  )
}
