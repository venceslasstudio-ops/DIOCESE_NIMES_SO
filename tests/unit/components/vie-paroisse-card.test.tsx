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
  describe('titres formatés par type', () => {
    it('décès : "Nous prions pour Marie Dupont"', () => {
      render(
        <ul>
          <VieParoisseCard item={makeItem({ type: 'deces' })} />
        </ul>,
      )
      expect(screen.getByText(/Nous prions pour Marie Dupont/)).toBeDefined()
    })

    it('mariage : "Félicitations à..."', () => {
      render(
        <ul>
          <VieParoisseCard
            item={makeItem({
              type: 'mariage',
              nomPrincipal: 'Paul Martin',
              nomSecondaire: 'Sophie Leblanc',
            })}
          />
        </ul>,
      )
      expect(screen.getByText(/Félicitations à Paul Martin et Sophie Leblanc/)).toBeDefined()
    })

    it('baptême : "Bienvenue à Lucas Girard"', () => {
      render(
        <ul>
          <VieParoisseCard item={makeItem({ type: 'bapteme', nomPrincipal: 'Lucas Girard' })} />
        </ul>,
      )
      expect(screen.getByText(/Bienvenue à Lucas Girard/)).toBeDefined()
    })
  })

  describe('masquage photo RGPD', () => {
    const photoObj = {
      id: 2,
      url: 'https://example.com/photo.jpg',
      alt: 'Portrait',
      width: 100,
      height: 100,
    }

    it("n'affiche PAS l'image si consentementPhoto === false", () => {
      render(
        <ul>
          <VieParoisseCard
            item={makeItem({
              consentementPhoto: false,
              photo: photoObj as unknown as VieParoisseItem['photo'],
            })}
          />
        </ul>,
      )
      expect(screen.queryByTestId('next-image')).toBeNull()
    })

    it("n'affiche PAS l'image si photo est null (même consentement true)", () => {
      render(
        <ul>
          <VieParoisseCard item={makeItem({ consentementPhoto: true, photo: null })} />
        </ul>,
      )
      expect(screen.queryByTestId('next-image')).toBeNull()
    })

    it("affiche l'image si consentementPhoto === true et photo présente", () => {
      render(
        <ul>
          <VieParoisseCard
            item={makeItem({
              consentementPhoto: true,
              photo: photoObj as unknown as VieParoisseItem['photo'],
            })}
          />
        </ul>,
      )
      expect(screen.getByTestId('next-image')).toBeDefined()
    })

    it("n'expose JAMAIS l'URL photo dans le DOM si consentementPhoto === false", () => {
      const { container } = render(
        <ul>
          <VieParoisseCard
            item={makeItem({
              consentementPhoto: false,
              photo: photoObj as unknown as VieParoisseItem['photo'],
            })}
          />
        </ul>,
      )
      expect(container.innerHTML).not.toContain('example.com/photo.jpg')
    })
  })

  describe('nomAffiche — consentementPublication', () => {
    it('masque le nom si consentementPublication === false', () => {
      render(
        <ul>
          <VieParoisseCard
            item={makeItem({ consentementPublication: false, nomPrincipal: 'Marie Dupont' })}
          />
        </ul>,
      )
      expect(screen.getByText(/Nous prions pour Marie D\./)).toBeDefined()
      expect(screen.queryByText(/Marie Dupont/)).toBeNull()
    })
  })

  describe('pastille paroisse', () => {
    it('affiche la pastille paroisse si showParoisse === true', () => {
      render(
        <ul>
          <VieParoisseCard item={makeItem()} showParoisse />
        </ul>,
      )
      expect(screen.getByText('Bethléem')).toBeDefined()
    })

    it('ne pas afficher la pastille paroisse si showParoisse === false', () => {
      render(
        <ul>
          <VieParoisseCard item={makeItem()} showParoisse={false} />
        </ul>,
      )
      expect(screen.queryByText('Bethléem')).toBeNull()
    })
  })

  describe('sanitisation couleur (CSS injection)', () => {
    it('refuse une couleur non-hex et naffiche pas de style inline dangereux', () => {
      const { container } = render(
        <ul>
          <VieParoisseCard
            item={makeItem({
              paroisse: { id: 1, nom: 'Bethléem', slug: 'bethleem', couleur: 'red; color:pink' },
            })}
            showParoisse
          />
        </ul>,
      )
      expect(container.innerHTML).not.toContain('red; color:pink')
    })

    it('accepte une couleur hex valide et applique un style inline', () => {
      const { container } = render(
        <ul>
          <VieParoisseCard
            item={makeItem({
              paroisse: { id: 1, nom: 'Bethléem', slug: 'bethleem', couleur: '#4A90D9' },
            })}
            showParoisse
          />
        </ul>,
      )
      // jsdom convertit #hex en rgb() — on vérifie juste qu'un style background-color est appliqué
      const badge = container.querySelector('span[style]')
      expect(badge).not.toBeNull()
      expect(badge?.getAttribute('style')).toMatch(/background-color/)
    })
  })

  describe('alt photo fallback', () => {
    it('utilise le label du type comme alt si photo.alt est vide', () => {
      const photoObj = {
        id: 2,
        url: 'https://example.com/photo.jpg',
        alt: '',
        width: 100,
        height: 100,
      }
      render(
        <ul>
          <VieParoisseCard
            item={makeItem({
              consentementPhoto: true,
              photo: photoObj as unknown as VieParoisseItem['photo'],
            })}
          />
        </ul>,
      )
      const img = screen.getByTestId('next-image')
      expect(img.getAttribute('alt')).toBeTruthy()
      expect(img.getAttribute('alt')).not.toBe('')
    })
  })
})
