import '@testing-library/jest-dom/vitest'
import React from 'react'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { useRouter, useSearchParams } from 'next/navigation'

// jsdom dans cet env Vitest expose `localStorage` mais sans méthodes utilisables
// (warning "--localstorage-file was provided without a valid path"). On force
// un polyfill propre pour fiabiliser le test.
{
  const store = new Map<string, string>()
  const ls: Storage = {
    getItem: (k: string) => store.get(k) ?? null,
    setItem: (k: string, v: string) => {
      store.set(k, v)
    },
    removeItem: (k: string) => {
      store.delete(k)
    },
    clear: () => {
      store.clear()
    },
    key: (i: number) => Array.from(store.keys())[i] ?? null,
    get length() {
      return store.size
    },
  }
  Object.defineProperty(window, 'localStorage', { value: ls, configurable: true, writable: true })
  Object.defineProperty(globalThis, 'localStorage', {
    value: ls,
    configurable: true,
    writable: true,
  })
}
const ls: Storage = window.localStorage
// React doit être importé pour le runtime JSX classique utilisé par esbuild/vitest ici.
void React

import { usePathname } from 'next/navigation'
import type { Paroisse } from '../../payload-types'
import { ParishProvider, PARISH_STORAGE_KEY } from '../../lib/parish-context'
import { ParishSelector } from './parish-selector'

const paroissesFixture: Paroisse[] = [
  {
    id: 1,
    nom: 'Bethléem',
    slug: 'bethleem',
    couleur: '#7A9E7E',
    horairesActifs: 'hiver',
    ordreAffichage: 1,
  } as Paroisse,
  {
    id: 2,
    nom: 'Notre-Dame des Enfants',
    slug: 'notre-dame-des-enfants',
    couleur: '#2E5E5C',
    horairesActifs: 'hiver',
    ordreAffichage: 2,
  } as Paroisse,
  {
    id: 3,
    nom: 'Caissargues',
    slug: 'caissargues',
    couleur: '#A04B4B',
    horairesActifs: 'hiver',
    ordreAffichage: 3,
  } as Paroisse,
  {
    id: 4,
    nom: 'Saint-Pierre',
    slug: 'saint-pierre',
    couleur: '#D4AF37',
    horairesActifs: 'hiver',
    ordreAffichage: 4,
  } as Paroisse,
  {
    id: 5,
    nom: 'Saint-Césaire',
    slug: 'saint-cesaire',
    couleur: '#5B3A8E',
    horairesActifs: 'hiver',
    ordreAffichage: 5,
  } as Paroisse,
]

function renderWith({
  defaultParish = null,
  searchParams = new URLSearchParams(),
}: {
  defaultParish?: string | null
  searchParams?: URLSearchParams
} = {}) {
  vi.mocked(useSearchParams).mockReturnValue(searchParams as ReturnType<typeof useSearchParams>)
  return render(
    <ParishProvider paroisses={paroissesFixture} defaultParish={defaultParish}>
      <ParishSelector />
    </ParishProvider>,
  )
}

describe('<ParishSelector />', () => {
  beforeEach(() => {
    vi.mocked(usePathname).mockReturnValue('/communaute')
    try {
      ls.removeItem(PARISH_STORAGE_KEY)
    } catch {
      /* no-op */
    }
  })
  afterEach(() => {
    cleanup()
    try {
      ls.removeItem(PARISH_STORAGE_KEY)
    } catch {
      /* no-op */
    }
  })

  it('rend "Toutes" + 5 paroisses', () => {
    renderWith()
    expect(screen.getByRole('tab', { name: /Paroisse Toutes/ })).toBeInTheDocument()
    expect(screen.getByRole('tab', { name: /Paroisse Bethléem/ })).toBeInTheDocument()
    expect(screen.getByRole('tab', { name: /Paroisse Saint-Césaire/ })).toBeInTheDocument()
    expect(screen.getAllByRole('tab')).toHaveLength(6)
  })

  it('par défaut sélectionne "Toutes" si aucun defaultParish', () => {
    renderWith()
    expect(screen.getByRole('tab', { name: /Paroisse Toutes/ })).toHaveAttribute(
      'aria-selected',
      'true',
    )
  })

  it('utilise Settings.defaultParish si valide', () => {
    renderWith({ defaultParish: 'bethleem' })
    expect(screen.getByRole('tab', { name: /Paroisse Bethléem/ })).toHaveAttribute(
      'aria-selected',
      'true',
    )
  })

  it('clic → écrit dans localStorage et appelle router.replace', () => {
    const replace = vi.fn()
    vi.mocked(useRouter).mockReturnValue({
      push: vi.fn(),
      replace,
      prefetch: vi.fn(),
      back: vi.fn(),
      forward: vi.fn(),
      refresh: vi.fn(),
    })

    renderWith()
    fireEvent.click(screen.getByRole('tab', { name: /Paroisse Caissargues/ }))

    expect(ls.getItem(PARISH_STORAGE_KEY)).toBe('caissargues')
    expect(replace).toHaveBeenCalledWith(
      expect.stringContaining('paroisse=caissargues'),
      expect.any(Object),
    )
  })

  it('au mount, valeur localStorage prioritaire sur defaultParish', () => {
    ls.setItem(PARISH_STORAGE_KEY, 'saint-pierre')
    renderWith({ defaultParish: 'bethleem' })
    expect(screen.getByRole('tab', { name: /Paroisse Saint-Pierre/ })).toHaveAttribute(
      'aria-selected',
      'true',
    )
  })

  it('searchParams ?paroisse=<slug> prioritaire sur localStorage', () => {
    ls.setItem(PARISH_STORAGE_KEY, 'saint-pierre')
    renderWith({ searchParams: new URLSearchParams('paroisse=caissargues') })
    expect(screen.getByRole('tab', { name: /Paroisse Caissargues/ })).toHaveAttribute(
      'aria-selected',
      'true',
    )
  })

  it('slug invalide dans localStorage → fallback default', () => {
    ls.setItem(PARISH_STORAGE_KEY, 'fake-slug')
    renderWith({ defaultParish: 'bethleem' })
    expect(screen.getByRole('tab', { name: /Paroisse Bethléem/ })).toHaveAttribute(
      'aria-selected',
      'true',
    )
  })

  it('navigation clavier ArrowRight cycle vers la pilule suivante', () => {
    renderWith({ defaultParish: 'bethleem' })
    const active = screen.getByRole('tab', { name: /Paroisse Bethléem/ })
    fireEvent.keyDown(active, { key: 'ArrowRight' })
    expect(screen.getByRole('tab', { name: /Paroisse Notre-Dame des Enfants/ })).toHaveAttribute(
      'aria-selected',
      'true',
    )
  })

  it('Home → première pilule, End → dernière', () => {
    renderWith({ defaultParish: 'caissargues' })
    fireEvent.keyDown(screen.getByRole('tab', { name: /Paroisse Caissargues/ }), { key: 'Home' })
    expect(screen.getByRole('tab', { name: /Paroisse Toutes/ })).toHaveAttribute(
      'aria-selected',
      'true',
    )
    fireEvent.keyDown(screen.getByRole('tab', { name: /Paroisse Toutes/ }), { key: 'End' })
    expect(screen.getByRole('tab', { name: /Paroisse Saint-Césaire/ })).toHaveAttribute(
      'aria-selected',
      'true',
    )
  })
})
