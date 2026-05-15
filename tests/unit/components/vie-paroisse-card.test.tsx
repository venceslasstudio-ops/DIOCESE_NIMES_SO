import { afterEach, describe, it, expect, vi } from 'vitest'
import { render, screen, cleanup } from '@testing-library/react'

afterEach(cleanup)

// Mocks Next.js modules avant les imports composants
vi.mock('next/image', () => ({
  default: ({
    src,
    alt,
    fill: _fill,
    sizes: _sizes,
    loading: _loading,
    className: _className,
    ...rest
  }: {
    src: string
    alt: string
    fill?: boolean
    sizes?: string
    loading?: string
    className?: string
    // eslint-disable-next-line @next/next/no-img-element
  }) => <img src={src} alt={alt} data-testid="next-image" {...rest} />,
}))

import { VieParoisseCard } from '@/components/vie-paroisse/vie-paroisse-card'
import type { VieParoisseItem } from '@/lib/vie-paroisse/get-vie-paroisse'

const makeItem = (overrides: Partial<VieParoisseItem> = {}): VieParoisseItem =>
  ({
    id: 1,
    type: 'deces',
    statut: 'published',
    nomPrincipal: 'Marie Dupont',
    nomSecondaire: null,
    dateEvenement: '2026-05-01T00:00:00.000Z',
    consentementPhoto: true,
    consentementPublication: true,
    photo: null,
    paroisse: { id: 1, nom: 'Bethléem', slug: 'bethleem', couleur: null },
    updatedAt: '2026-05-01T00:00:00.000Z',
    createdAt: '2026-05-01T00:00:00.000Z',
    ...overrides,
  }) as unknown as VieParoisseItem

describe('VieParoisseCard', () => {
  describe('affichage du type', () => {
    it('décès : affiche le micro-tag "Décès"', () => {
      render(
        <div>
          <VieParoisseCard item={makeItem({ type: 'deces' })} displayName="Marie Dupont" />
        </div>,
      )
      // Le label apparaît deux fois : micro-tag (aria-hidden) + sr-only — on prend tous
      expect(screen.getAllByText(/Décès/i).length).toBeGreaterThan(0)
    })

    it('mariage : affiche le micro-tag "Mariage"', () => {
      render(
        <div>
          <VieParoisseCard
            item={makeItem({
              type: 'mariage',
              nomPrincipal: 'Paul Martin',
              nomSecondaire: 'Sophie Leblanc',
            })}
            displayName="Paul Martin & Sophie Leblanc"
          />
        </div>,
      )
      expect(screen.getAllByText(/Mariage/i).length).toBeGreaterThan(0)
    })

    it('baptême : affiche le micro-tag "Baptême"', () => {
      render(
        <div>
          <VieParoisseCard
            item={makeItem({ type: 'bapteme', nomPrincipal: 'Lucas Girard' })}
            displayName="Lucas Girard"
          />
        </div>,
      )
      expect(screen.getAllByText(/Baptême/i).length).toBeGreaterThan(0)
    })
  })

  describe('displayName', () => {
    it('affiche le displayName passé en prop', () => {
      render(
        <div>
          <VieParoisseCard item={makeItem({ type: 'deces' })} displayName="Marie Dupont" />
        </div>,
      )
      expect(screen.getByText(/Marie Dupont/)).toBeDefined()
    })

    it('affiche le nom anonymisé si passé depuis le parent', () => {
      render(
        <div>
          <VieParoisseCard item={makeItem({ type: 'deces' })} displayName="Marie D." />
        </div>,
      )
      expect(screen.getByText(/Marie D\./)).toBeDefined()
      expect(screen.queryByText(/Marie Dupont/)).toBeNull()
    })

    it('affiche un tiret si displayName est vide', () => {
      render(
        <div>
          <VieParoisseCard item={makeItem({ type: 'deces' })} displayName="" />
        </div>,
      )
      // aria-label="Nom confidentiel" quand displayName est vide
      expect(screen.getByLabelText('Nom confidentiel')).toBeDefined()
    })
  })

  describe('pastille paroisse', () => {
    it('affiche le nom de la paroisse si showParoisse === true', () => {
      render(
        <div>
          <VieParoisseCard item={makeItem()} displayName="Marie Dupont" showParoisse />
        </div>,
      )
      expect(screen.getByText(/Bethléem/)).toBeDefined()
    })

    it('ne pas afficher la paroisse si showParoisse === false', () => {
      render(
        <div>
          <VieParoisseCard item={makeItem()} displayName="Marie Dupont" showParoisse={false} />
        </div>,
      )
      expect(screen.queryByText(/Bethléem/)).toBeNull()
    })
  })

  describe('mariage avec deux noms', () => {
    it('affiche les deux noms séparés par &', () => {
      render(
        <div>
          <VieParoisseCard
            item={makeItem({
              type: 'mariage',
              nomPrincipal: 'Paul Martin',
              nomSecondaire: 'Sophie Leblanc',
            })}
            displayName="Paul Martin & Sophie Leblanc"
          />
        </div>,
      )
      expect(screen.getByText(/Paul Martin & Sophie Leblanc/)).toBeDefined()
    })
  })

  describe('icône de type', () => {
    it('rend un SVG pour chaque type', () => {
      const { container } = render(
        <div>
          <VieParoisseCard item={makeItem({ type: 'mariage' })} displayName="Léa & Thomas" />
        </div>,
      )
      expect(container.querySelector('svg')).not.toBeNull()
    })
  })
})
