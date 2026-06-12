/**
 * Primitives de skeleton de l'espace contributeur (M6 — navigation muette).
 *
 * Server Components purs : uniquement la classe `.skeleton` de tokens.css
 * (shimmer, désactivé par prefers-reduced-motion). Règle B9 : jamais de
 * spinner. Chaque loading.tsx approxime la structure réelle de son écran
 * pour minimiser le layout shift à l'arrivée des données.
 */
import type * as React from 'react'

// ─────────────────────────────────────────────────────────────
// Bloc shimmer générique
// ─────────────────────────────────────────────────────────────
export function Sk({
  w,
  h,
  r = 6,
  style,
}: {
  w: number | string
  h: number
  r?: number
  style?: React.CSSProperties
}) {
  return (
    <span
      className="skeleton"
      aria-hidden="true"
      style={{ display: 'block', width: w, height: h, borderRadius: r, flexShrink: 0, ...style }}
    />
  )
}

// ─────────────────────────────────────────────────────────────
// Top bar — variantes wordmark (accueil) et retour+titre
// ─────────────────────────────────────────────────────────────
export function SkTopBar({ back = false }: { back?: boolean }) {
  return (
    <div className="c-topbar" aria-hidden="true">
      <Sk w={36} h={36} r={back ? 12 : 10} />
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 5, minWidth: 0 }}>
        <Sk w={back ? 110 : 126} h={13} r={4} />
        <Sk w={back ? 64 : 92} h={8} r={4} />
      </div>
      <Sk w={36} h={36} r={12} />
      <Sk w={36} h={36} r={18} />
    </div>
  )
}

// ─────────────────────────────────────────────────────────────
// Dock pilule flottant — même gabarit que CNavbar
// ─────────────────────────────────────────────────────────────
export function SkDock() {
  return (
    <div className="c-navbar" aria-hidden="true">
      {[0, 1].map((i) => (
        <SkDockTab key={i} />
      ))}
      <Sk w={52} h={52} r={999} style={{ margin: '-10px 4px', alignSelf: 'center' }} />
      {[2, 3].map((i) => (
        <SkDockTab key={i} />
      ))}
    </div>
  )
}

function SkDockTab() {
  return (
    <div
      style={{
        minWidth: 60,
        padding: '7px 10px',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        gap: 4,
      }}
    >
      <Sk w={21} h={21} r={7} />
      <Sk w={34} h={8} r={4} />
    </div>
  )
}

// ─────────────────────────────────────────────────────────────
// Coquille d'écran : frame + topbar + scroll + dock
// ─────────────────────────────────────────────────────────────
export function SkShell({ back = false, children }: { back?: boolean; children: React.ReactNode }) {
  return (
    <div className="c-app">
      <div className="c-frame" role="status" aria-busy="true" aria-label="Chargement de l’écran">
        <SkTopBar back={back} />
        <div className="c-scroll">{children}</div>
        <SkDock />
      </div>
    </div>
  )
}

// ─────────────────────────────────────────────────────────────
// Briques d'écran
// ─────────────────────────────────────────────────────────────

/** Rangée de chips de filtre (pilules h 26). */
export function SkChipRow({ widths }: { widths: number[] }) {
  return (
    <div style={{ display: 'flex', gap: 6, padding: '0 14px', overflow: 'hidden' }}>
      {widths.map((w, i) => (
        <Sk key={i} w={w} h={26} r={999} />
      ))}
    </div>
  )
}

/** Carte de liste : tuile d'icône + titre + métadonnées. */
export function SkCard({ lines = 2 }: { lines?: 2 | 3 }) {
  return (
    <div className="surface" style={{ padding: 12, display: 'flex', gap: 12 }}>
      <Sk w={38} h={38} r={12} />
      <div style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', gap: 7 }}>
        <Sk w="72%" h={13} r={4} />
        <Sk w="46%" h={10} r={4} />
        {lines === 3 ? <Sk w="58%" h={10} r={4} /> : null}
      </div>
    </div>
  )
}

/** Tuile KPI (label + grande valeur). */
export function SkKpi() {
  return (
    <div className="surface" style={{ padding: 14 }}>
      <Sk w={86} h={9} r={4} />
      <Sk w={44} h={28} r={6} style={{ marginTop: 12 }} />
    </div>
  )
}

/** En-tête de section (titre de CSecH). */
export function SkSectionTitle({ w = 140 }: { w?: number }) {
  return (
    <div style={{ padding: '20px 16px 10px' }}>
      <Sk w={w} h={16} r={4} />
    </div>
  )
}

/** Ligne d'une liste à rangées (profil, activité…). */
export function SkRow({ last = false }: { last?: boolean }) {
  return (
    <div
      style={{
        display: 'flex',
        alignItems: 'center',
        gap: 12,
        padding: '12px 0',
        borderBottom: last ? 'none' : '1px solid var(--c-hairline)',
      }}
    >
      <Sk w={38} h={38} r={12} />
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 6 }}>
        <Sk w="55%" h={12} r={4} />
        <Sk w="35%" h={9} r={4} />
      </div>
      <Sk w={15} h={15} r={4} />
    </div>
  )
}
