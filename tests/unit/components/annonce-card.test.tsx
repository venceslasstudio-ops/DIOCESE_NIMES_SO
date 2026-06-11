import { afterEach, describe, it, expect, vi } from 'vitest'
import { render, screen, cleanup } from '@testing-library/react'

afterEach(cleanup)

vi.mock('next/image', () => ({
  default: ({
    src,
    alt,
    fill: _fill,
    sizes: _sizes,
    loading: _loading,
    priority: _priority,
    className: _className,
  }: {
    src: string
    alt: string
    fill?: boolean
    sizes?: string
    loading?: string
    priority?: boolean
    className?: string
    // eslint-disable-next-line @next/next/no-img-element
  }) => <img src={src} alt={alt} data-testid="annonce-image" />,
}))

vi.mock('next/link', () => ({
  default: ({ children, href, ...props }: { children: React.ReactNode; href: string }) => (
    <a href={href} {...props}>
      {children}
    </a>
  ),
}))

vi.mock('date-fns', () => ({
  formatDistanceToNow: () => 'il y a 2 jours',
  differenceInDays: () => 2,
  format: () => '18 mai',
}))
vi.mock('date-fns/locale', () => ({ fr: {} }))

import { AnnonceCard } from '@/components/feed/annonce-card'
import type { Annonce } from '@/payload-types'

const makeAnnonce = (overrides: Partial<Annonce> = {}): Annonce => ({
  id: 1,
  titre: 'Annonce de test',
  slug: 'annonce-de-test',
  contenu: {
    root: {
      type: 'root',
      children: [],
      direction: null,
      format: '',
      indent: 0,
      version: 1,
    },
  },
  extrait: 'Ceci est un extrait de test.',
  paroisse: {
    id: 1,
    nom: 'Bethleem',
    slug: 'bethleem',
    couleur: '#7A9E7E',
    updatedAt: '',
    createdAt: '',
  },
  categorie: 'annonce',
  statut: 'published',
  publishedAt: '2026-05-06T10:00:00.000Z',
  photo: null,
  lienExterne: null,
  dateExpiration: null,
  auteur: null,
  commentaireModeration: null,
  updatedAt: '2026-05-06T10:00:00.000Z',
  createdAt: '2026-05-06T10:00:00.000Z',
  ...overrides,
})

describe('AnnonceCard', () => {
  it('affiche le titre et extrait', () => {
    render(<AnnonceCard annonce={makeAnnonce()} />)
    expect(screen.getByRole('heading', { level: 2 })).toHaveTextContent('Annonce de test')
    expect(screen.getByText('Ceci est un extrait de test.')).toBeInTheDocument()
  })

  it('affiche la date relative', () => {
    render(<AnnonceCard annonce={makeAnnonce()} />)
    expect(screen.getByText('il y a 2 jours')).toBeInTheDocument()
  })

  it('affiche le badge categorie urgence', () => {
    render(<AnnonceCard annonce={makeAnnonce({ categorie: 'urgence' })} />)
    expect(screen.getByText('Urgence')).toBeInTheDocument()
  })

  it('affiche image si photo presente', () => {
    const annonce = makeAnnonce({
      photo: {
        id: 10,
        url: '/test-image.jpg',
        alt: 'Photo test',
        filename: 'test.jpg',
        mimeType: 'image/jpeg',
        filesize: 1000,
        width: 800,
        height: 450,
        updatedAt: '',
        createdAt: '',
      } as Annonce['photo'],
    })
    render(<AnnonceCard annonce={annonce} />)
    expect(screen.getByTestId('annonce-image')).toBeInTheDocument()
  })

  it('pas image si pas de photo', () => {
    render(<AnnonceCard annonce={makeAnnonce({ photo: null })} />)
    expect(screen.queryByTestId('annonce-image')).toBeNull()
  })

  it('pas extrait si absent', () => {
    render(<AnnonceCard annonce={makeAnnonce({ extrait: null })} />)
    expect(screen.queryByText('Ceci est un extrait de test.')).toBeNull()
  })

  it('affiche la pastille paroisse si showParoisse=true', () => {
    render(<AnnonceCard annonce={makeAnnonce()} showParoisse={true} />)
    expect(screen.getByText('Bethleem')).toBeInTheDocument()
  })

  it('masque la pastille paroisse si showParoisse=false', () => {
    render(<AnnonceCard annonce={makeAnnonce()} showParoisse={false} />)
    expect(screen.queryByText('Bethleem')).toBeNull()
  })

  it('lien pointe vers /annonces/[slug]', () => {
    render(<AnnonceCard annonce={makeAnnonce({ slug: 'mon-annonce' })} />)
    const link = screen.getByRole('link', { name: 'Annonce de test' })
    expect(link).toHaveAttribute('href', '/annonces/mon-annonce')
  })

  it('utilise id si slug absent', () => {
    render(<AnnonceCard annonce={makeAnnonce({ slug: null })} />)
    const link = screen.getByRole('link', { name: 'Annonce de test' })
    expect(link).toHaveAttribute('href', '/annonces/1')
  })
})
