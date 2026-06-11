'use client'

import Image from 'next/image'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { Bell, Check, ChevronDown, Search, UserRound } from 'lucide-react'

import { ALL_PAROISSES, useParish } from '../../lib/parish-context'
import { paroisseColor } from '../../lib/paroisses/colors'
import { useAppReducedMotion } from '../../lib/motion'
import { isActive } from '../navbar/navbar-shell-config'

/**
 * Top bar marine du diocèse (DESIGN.md B5) — sticky sur toutes les routes.
 * Logo à cheval sur le bord bas (comme nimes-catholique.fr), dropdown
 * paroisse (remplace la rangée de pilules), recherche, et nav principale
 * sur desktop. Porte les contrats e2e : id="main-nav", data-mounted-at,
 * aria-label "Navigation principale".
 */

const NAV_LINKS = [
  { href: '/', label: 'Accueil' },
  { href: '/prier', label: 'Prier' },
  { href: '/communaute', label: 'Communauté' },
  { href: '/paroisses', label: 'Paroisses' },
  { href: '/demarches', label: 'Démarches' },
  { href: '/dons', label: 'Dons' },
] as const

const HIDDEN_PREFIXES = ['/admin', '/connexion', '/onboarding', '/maintenance'] as const

export function TopBar() {
  const pathname = usePathname()
  const navRef = useRef<HTMLElement>(null)

  // Contrat e2e (smoke.spec.ts) : data-mounted-at posé une seule fois au mount.
  useEffect(() => {
    if (navRef.current && !navRef.current.hasAttribute('data-mounted-at')) {
      navRef.current.setAttribute('data-mounted-at', String(Date.now()))
    }
  }, [])

  if (pathname && HIDDEN_PREFIXES.some((p) => pathname.startsWith(p))) return null

  // Pattern iOS « large → inline » : le logo à cheval n'existe que sur
  // l'accueil (le hero aurora absorbe le débord). Ailleurs il rentre dans
  // la barre pour ne jamais chevaucher les titres de page (P0 persona).
  const isHome = pathname === '/'

  return (
    <nav id="main-nav" ref={navRef} aria-label="Navigation principale" className="topbar">
      <div className="topbar-inner">
        <Link
          href="/"
          aria-label="Accueil — Paroisses Nîmes Sud-Ouest"
          className={`topbar-logo ${isHome ? '' : 'inline'}`}
        >
          <Image
            src="/branding/logo-cercle.png"
            width={48}
            height={48}
            alt=""
            priority
            style={{ display: 'block', objectFit: 'contain' }}
          />
        </Link>

        {/* Wordmark compact (mobile + desktop) */}
        <Link
          href="/"
          className="hidden min-[420px]:block"
          style={{
            color: '#fff',
            textDecoration: 'none',
            fontWeight: 700,
            fontSize: 15,
            letterSpacing: '-0.02em',
            whiteSpace: 'nowrap',
          }}
        >
          Nîmes Sud-Ouest
        </Link>

        {/* Nav desktop */}
        <div className="ml-2 hidden items-center gap-1 md:flex" role="list">
          {NAV_LINKS.map((l) => (
            <Link
              key={l.href}
              href={l.href}
              className={`topbar-link ${isActive(pathname, l.href) ? 'active' : ''}`}
              aria-current={isActive(pathname, l.href) ? 'page' : undefined}
            >
              {l.label}
            </Link>
          ))}
        </div>

        <div style={{ flex: 1 }} />

        {/* Icônes desktop : notifications + profil (la tab bar les porte en mobile) */}
        <Link
          href="/notifications"
          aria-label="Notifications"
          className="topbar-link hidden md:inline-flex"
          style={{ padding: 8 }}
        >
          <Bell size={18} strokeWidth={2} aria-hidden="true" />
        </Link>
        <Link
          href="/parametres"
          aria-label="Paramètres"
          className="topbar-link hidden md:inline-flex"
          style={{ padding: 8 }}
        >
          <UserRound size={18} strokeWidth={2} aria-hidden="true" />
        </Link>
        <Link
          href="/recherche"
          aria-label="Rechercher"
          className="topbar-link"
          style={{ padding: 8 }}
        >
          <Search size={18} strokeWidth={2} aria-hidden="true" />
        </Link>

        <ParishDropdown />
      </div>
    </nav>
  )
}

function ParishDropdown() {
  const { selectedParish, setSelectedParish, paroisses } = useParish()
  const reduced = useAppReducedMotion()
  const [open, setOpen] = useState(false)
  const rootRef = useRef<HTMLDivElement>(null)

  // Fermeture clic-extérieur + Escape
  useEffect(() => {
    if (!open) return
    const onPointer = (e: PointerEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) setOpen(false)
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false)
    }
    document.addEventListener('pointerdown', onPointer)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('pointerdown', onPointer)
      document.removeEventListener('keydown', onKey)
    }
  }, [open])

  const items = [
    { slug: ALL_PAROISSES, nom: 'Toutes les paroisses', color: null as string | null },
    ...paroisses.map((p) => {
      const short = (p as { nomCourt?: string }).nomCourt
      return {
        slug: p.slug,
        nom: short && short.length > 0 ? short : p.nom,
        color: paroisseColor(p.slug),
      }
    }),
  ]
  const fallback = {
    slug: ALL_PAROISSES,
    nom: 'Toutes les paroisses',
    color: null as string | null,
  }
  const current = items.find((i) => i.slug === selectedParish) ?? items[0] ?? fallback

  return (
    <div ref={rootRef} style={{ position: 'relative' }} data-testid="parish-selector">
      <button
        type="button"
        className="parish-trigger"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={`Paroisse : ${current.nom}`}
        onClick={() => {
          setOpen((v) => !v)
        }}
      >
        {current.color ? (
          <span className="dot" style={{ background: '#fff', width: 7, height: 7 }} aria-hidden />
        ) : null}
        <span style={{ maxWidth: 130, overflow: 'hidden', textOverflow: 'ellipsis' }}>
          {current.nom}
        </span>
        <ChevronDown
          size={14}
          strokeWidth={2.5}
          aria-hidden="true"
          style={{
            transform: open ? 'rotate(180deg)' : 'none',
            transition: 'transform 150ms var(--motion-ease)',
          }}
        />
      </button>

      <AnimatePresence>
        {open ? (
          <motion.div
            className="parish-menu"
            role="listbox"
            aria-label="Choisir une paroisse"
            initial={reduced ? { opacity: 0 } : { opacity: 0, y: -6, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={reduced ? { opacity: 0 } : { opacity: 0, y: -4, scale: 0.99 }}
            transition={{ duration: 0.15, ease: [0.4, 0, 0.2, 1] }}
          >
            {items.map((item) => {
              const selected = item.slug === selectedParish
              return (
                <button
                  key={item.slug}
                  type="button"
                  role="option"
                  aria-selected={selected}
                  className="parish-menu-item"
                  data-slug={item.slug}
                  onClick={() => {
                    setSelectedParish(item.slug)
                    setOpen(false)
                  }}
                >
                  <span
                    className="dot"
                    style={{
                      width: 9,
                      height: 9,
                      background: selected ? '#fff' : (item.color ?? 'var(--c-text-faint)'),
                    }}
                    aria-hidden="true"
                  />
                  <span style={{ flex: 1 }}>{item.nom}</span>
                  {selected ? <Check size={15} strokeWidth={2.5} aria-hidden="true" /> : null}
                </button>
              )
            })}
          </motion.div>
        ) : null}
      </AnimatePresence>
    </div>
  )
}
