import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { render, screen, cleanup } from '@testing-library/react'
import userEvent from '@testing-library/user-event'

afterEach(cleanup)

// ─── Mocks ────────────────────────────────────────────────────────────

vi.mock('@/lib/supabase/client', () => ({
  createBrowserClient: vi.fn(),
}))

vi.mock('@/app/actions/commentaires', () => ({
  addComment: vi.fn(),
  editComment: vi.fn(),
  softDeleteComment: vi.fn(),
}))

vi.mock('@/lib/analytics/plausible', () => ({
  trackEvent: vi.fn(),
}))

vi.mock('sonner', () => ({
  toast: { success: vi.fn(), error: vi.fn() },
}))

vi.mock('next/image', () => ({
  default: ({ src, alt }: { src: string; alt: string }) => (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={src} alt={alt} />
  ),
}))

// ─── Supabase browser client mock factory ─────────────────────────────

import { createBrowserClient } from '@/lib/supabase/client'
import type { CommentWithAuthor } from '@/lib/comments/types'

const makeSupabaseMock = (overrides: Record<string, unknown> = {}) => {
  const channelMock = {
    on: vi.fn().mockReturnThis(),
    subscribe: vi.fn().mockReturnValue({ unsubscribe: vi.fn() }),
  }
  const removeMock = vi.fn()

  const supabase = {
    auth: {
      getUser: vi.fn().mockResolvedValue({ data: { user: null } }),
    },
    from: vi.fn().mockReturnValue({
      select: vi.fn().mockReturnThis(),
      eq: vi.fn().mockReturnThis(),
      in: vi.fn().mockReturnThis(),
      order: vi.fn().mockReturnThis(),
      limit: vi.fn().mockReturnThis(),
      lt: vi.fn().mockReturnThis(),
      gt: vi.fn().mockReturnThis(),
      maybeSingle: vi.fn().mockResolvedValue({ data: null, count: null }),
    }),
    channel: vi.fn().mockReturnValue(channelMock),
    removeChannel: removeMock,
    ...overrides,
  }
  vi.mocked(createBrowserClient).mockReturnValue(
    supabase as unknown as ReturnType<typeof createBrowserClient>,
  )
  return { supabase, channelMock, removeMock }
}

// ─── Comment fixtures ──────────────────────────────────────────────────

const makeComment = (overrides: Partial<CommentWithAuthor> = {}): CommentWithAuthor => ({
  id: 'c1',
  annonce_id: '42',
  user_id: 'user-uuid',
  contenu: 'Bonjour la communauté !',
  edited_at: null,
  deleted_at: null,
  is_flagged: false,
  created_at: new Date(Date.now() - 30_000).toISOString(), // 30 s ago — in 5-min window
  author_nom: 'Marie Dupont',
  author_photo: null,
  ...overrides,
})

// ─── CommentsSection ──────────────────────────────────────────────────

import { CommentsSection } from '@/components/annonces/comments-section'

describe('CommentsSection — rendu liste', () => {
  beforeEach(() => {
    makeSupabaseMock()
  })

  it('affiche le compteur avec aria-live', async () => {
    const { supabase } = makeSupabaseMock()
    let callCount = 0
    supabase.from = vi.fn().mockImplementation(() => ({
      select: vi.fn().mockReturnThis(),
      eq: vi.fn().mockReturnThis(),
      in: vi.fn().mockReturnThis(),
      order: vi.fn().mockReturnThis(),
      limit: vi.fn().mockReturnThis(),
      then: (resolve: (v: { data: unknown[] | null; count: number | null }) => void) => {
        callCount++
        // First call = count query, second = rows, third = profiles
        if (callCount === 1) return Promise.resolve({ data: [], count: 3 }).then(resolve)
        return Promise.resolve({ data: [], count: null }).then(resolve)
      },
    }))

    render(<CommentsSection annonceId={42} />)

    const counter = await screen.findByRole('status')
    expect(counter).toBeDefined()
  })

  it('affiche "Aucun commentaire" si liste vide', async () => {
    const { supabase } = makeSupabaseMock()
    supabase.from = vi.fn().mockReturnValue({
      select: vi.fn().mockReturnThis(),
      eq: vi.fn().mockReturnThis(),
      in: vi.fn().mockReturnThis(),
      order: vi.fn().mockReturnThis(),
      limit: vi.fn().mockReturnThis(),
      then: (resolve: (v: { data: unknown[]; count: number | null }) => void) =>
        Promise.resolve({ data: [], count: 0 }).then(resolve),
    })

    render(<CommentsSection annonceId={42} />)
    expect(await screen.findByText(/Aucun commentaire/)).toBeDefined()
  })

  it("masque le contenu d'un soft-deleted comment", async () => {
    const deleted = makeComment({
      deleted_at: new Date().toISOString(),
      contenu: 'CONTENU_SECRET',
    })

    const { supabase } = makeSupabaseMock()
    let callCount = 0
    supabase.from = vi.fn().mockImplementation(() => ({
      select: vi.fn().mockReturnThis(),
      eq: vi.fn().mockReturnThis(),
      in: vi.fn().mockReturnThis(),
      order: vi.fn().mockReturnThis(),
      limit: vi.fn().mockReturnThis(),
      then: (resolve: (v: { data: unknown[] | null; count: number | null }) => void) => {
        callCount++
        if (callCount === 1) return Promise.resolve({ data: null, count: 1 }).then(resolve)
        if (callCount === 2) return Promise.resolve({ data: [deleted], count: null }).then(resolve)
        // profiles fetch
        return Promise.resolve({ data: [], count: null }).then(resolve)
      },
    }))

    render(<CommentsSection annonceId={42} />)

    expect(await screen.findByText('[Commentaire supprimé]')).toBeDefined()
    expect(screen.queryByText('CONTENU_SECRET')).toBeNull()
  })

  it("affiche le nom de l'auteur", async () => {
    const comment = makeComment({ author_nom: 'Jean-Pierre Martin' })

    const { supabase } = makeSupabaseMock()
    let callCount = 0
    supabase.from = vi.fn().mockImplementation(() => ({
      select: vi.fn().mockReturnThis(),
      eq: vi.fn().mockReturnThis(),
      in: vi.fn().mockReturnThis(),
      order: vi.fn().mockReturnThis(),
      limit: vi.fn().mockReturnThis(),
      then: (resolve: (v: { data: unknown[] | null; count: number | null }) => void) => {
        callCount++
        if (callCount === 1) return Promise.resolve({ data: null, count: 1 }).then(resolve)
        if (callCount === 2) return Promise.resolve({ data: [comment], count: null }).then(resolve)
        return Promise.resolve({
          data: [{ user_id: comment.user_id, nom: 'Jean-Pierre Martin', photo: null }],
          count: null,
        }).then(resolve)
      },
    }))

    render(<CommentsSection annonceId={42} />)
    expect(await screen.findByText('Jean-Pierre Martin')).toBeDefined()
  })

  it('nettoie le channel Realtime au démontage', async () => {
    const { supabase, removeMock } = makeSupabaseMock()
    supabase.from = vi.fn().mockReturnValue({
      select: vi.fn().mockReturnThis(),
      eq: vi.fn().mockReturnThis(),
      in: vi.fn().mockReturnThis(),
      order: vi.fn().mockReturnThis(),
      limit: vi.fn().mockReturnThis(),
      then: (resolve: (v: { data: unknown[]; count: number | null }) => void) =>
        Promise.resolve({ data: [], count: 0 }).then(resolve),
    })

    const { unmount } = render(<CommentsSection annonceId={42} />)
    await screen.findByRole('status')
    unmount()

    expect(removeMock).toHaveBeenCalledOnce()
  })
})

// ─── CommentForm — état non connecté ──────────────────────────────────

import { CommentForm } from '@/components/annonces/comment-form'

describe('CommentForm', () => {
  it('affiche le message de connexion si non authentifié', () => {
    render(
      <CommentForm annonceId="42" annonceSlug="test" paroisseSlug="bethleem" currentUser={null} />,
    )
    expect(screen.getByText(/Connectez-vous/i)).toBeDefined()
  })

  it('affiche le formulaire si connecté', () => {
    render(
      <CommentForm
        annonceId="42"
        annonceSlug="test"
        paroisseSlug="bethleem"
        currentUser={{ id: 'user-uuid' }}
      />,
    )
    expect(screen.getByRole('textbox')).toBeDefined()
    expect(screen.getByRole('button', { name: /Envoyer/i })).toBeDefined()
  })

  it('désactive le bouton si textarea vide', () => {
    render(
      <CommentForm
        annonceId="42"
        annonceSlug="test"
        paroisseSlug="bethleem"
        currentUser={{ id: 'user-uuid' }}
      />,
    )
    const btn = screen.getByRole<HTMLButtonElement>('button', { name: /Envoyer/i })
    expect(btn.disabled).toBe(true)
  })

  it('désactive le bouton si > 500 chars', async () => {
    const user = userEvent.setup()
    render(
      <CommentForm
        annonceId="42"
        annonceSlug="test"
        paroisseSlug="bethleem"
        currentUser={{ id: 'user-uuid' }}
      />,
    )
    const ta = screen.getByRole('textbox')
    await user.click(ta)
    await user.paste('a'.repeat(501))
    const btn = screen.getByRole<HTMLButtonElement>('button', { name: /Envoyer/i })
    expect(btn.disabled).toBe(true)
  })

  it('affiche le compteur de caractères', () => {
    render(
      <CommentForm
        annonceId="42"
        annonceSlug="test"
        paroisseSlug="bethleem"
        currentUser={{ id: 'user-uuid' }}
      />,
    )
    expect(screen.getByText('0/500')).toBeDefined()
  })
})

// ─── CommentItem — fenêtre 5 min ──────────────────────────────────────

import { CommentItem } from '@/components/annonces/comment-item'

describe('CommentItem', () => {
  it('affiche le bouton Modifier si dans la fenêtre 5 min', () => {
    const comment = makeComment({ user_id: 'me' })
    render(
      <ul>
        <CommentItem comment={comment} currentUserId="me" />
      </ul>,
    )
    expect(screen.getByRole('button', { name: /Modifier/i })).toBeDefined()
  })

  it('cache le bouton Modifier si hors de la fenêtre 5 min', () => {
    const oldDate = new Date(Date.now() - 6 * 60 * 1000).toISOString() // 6 min ago
    const comment = makeComment({ user_id: 'me', created_at: oldDate })
    render(
      <ul>
        <CommentItem comment={comment} currentUserId="me" />
      </ul>,
    )
    expect(screen.queryByRole('button', { name: /Modifier/i })).toBeNull()
  })

  it("affiche le bouton Supprimer pour l'auteur", () => {
    const comment = makeComment({ user_id: 'me' })
    render(
      <ul>
        <CommentItem comment={comment} currentUserId="me" />
      </ul>,
    )
    expect(screen.getByRole('button', { name: /Supprimer/i })).toBeDefined()
  })

  it('cache les boutons action pour un autre utilisateur', () => {
    const comment = makeComment({ user_id: 'other-user' })
    render(
      <ul>
        <CommentItem comment={comment} currentUserId="me" />
      </ul>,
    )
    expect(screen.queryByRole('button', { name: /Modifier/i })).toBeNull()
    expect(screen.queryByRole('button', { name: /Supprimer/i })).toBeNull()
  })

  it('affiche [Commentaire supprimé] pour un soft-deleted', () => {
    const comment = makeComment({
      user_id: 'me',
      deleted_at: new Date().toISOString(),
      contenu: 'visible?',
    })
    render(
      <ul>
        <CommentItem comment={comment} currentUserId="me" />
      </ul>,
    )
    expect(screen.getByText('[Commentaire supprimé]')).toBeDefined()
    expect(screen.queryByText('visible?')).toBeNull()
  })

  it('affiche le badge "modifié" si edited_at présent', () => {
    const comment = makeComment({ edited_at: new Date().toISOString() })
    render(
      <ul>
        <CommentItem comment={comment} currentUserId="other" />
      </ul>,
    )
    expect(screen.getByText('modifié')).toBeDefined()
  })

  it('affiche le dialog de confirmation au clic Supprimer', async () => {
    const user = userEvent.setup()
    const comment = makeComment({ user_id: 'me' })
    render(
      <ul>
        <CommentItem comment={comment} currentUserId="me" />
      </ul>,
    )
    await user.click(screen.getByRole('button', { name: /Supprimer/i }))
    expect(screen.getByRole('alertdialog')).toBeDefined()
    expect(screen.getByText(/Supprimer ce commentaire/i)).toBeDefined()
  })

  it('entre en mode édition inline au clic Modifier', async () => {
    const user = userEvent.setup()
    const comment = makeComment({ user_id: 'me' })
    render(
      <ul>
        <CommentItem comment={comment} currentUserId="me" />
      </ul>,
    )
    await user.click(screen.getByRole('button', { name: /Modifier/i }))
    expect(screen.getByRole<HTMLTextAreaElement>('textbox').value).toBe(comment.contenu)
  })
})

// ─── sanitizeContenu (lib) via Server Action ──────────────────────────
// Tests d'intégration de la sanitisation testés via unit lib/comments/sanitize.test.ts
// (créé ci-dessous). Ici on valide uniquement le comportement visible en composant.

describe('CommentForm — compteur couleur danger', () => {
  it('passe en rouge après 450 chars', async () => {
    const user = userEvent.setup()
    render(
      <CommentForm
        annonceId="42"
        annonceSlug="test"
        paroisseSlug="bethleem"
        currentUser={{ id: 'user-uuid' }}
      />,
    )
    const ta = screen.getByRole('textbox')
    await user.type(ta, 'x'.repeat(451))
    const counter = screen.getByText('451/500')
    expect(counter.className).toContain('destructive')
  })
})

// ─── CommentsSection a11y ─────────────────────────────────────────────

// ─── RLS 5-min edit window boundary tests ──────────────────────────

describe('CommentItem — fenêtre 5min avec vi.setSystemTime', () => {
  it('affiche Modifier si exactement 4:59 après création', () => {
    const createdAt = new Date('2025-05-08T12:00:00Z').toISOString()

    // Set time to 4 min 59 sec après
    vi.setSystemTime(new Date('2025-05-08T12:04:59Z'))

    const comment = makeComment({ user_id: 'me', created_at: createdAt })
    render(
      <ul>
        <CommentItem comment={comment} currentUserId="me" />
      </ul>,
    )
    expect(screen.getByRole('button', { name: /Modifier/i })).toBeDefined()

    vi.useRealTimers()
  })

  it('cache Modifier si 5:01 après création', () => {
    const createdAt = new Date('2025-05-08T12:00:00Z').toISOString()

    // Set time to 5 min 1 sec après
    vi.setSystemTime(new Date('2025-05-08T12:05:01Z'))

    const comment = makeComment({ user_id: 'me', created_at: createdAt })
    render(
      <ul>
        <CommentItem comment={comment} currentUserId="me" />
      </ul>,
    )
    expect(screen.queryByRole('button', { name: /Modifier/i })).toBeNull()

    vi.useRealTimers()
  })

  it('cache Modifier exactement à 5:00 (limite exclusive)', () => {
    const createdAt = new Date('2025-05-08T12:00:00Z').toISOString()

    // Set time à 5 min 00 sec exactement (5 * 60 * 1000 ms = 300000 ms)
    // La condition est < 5 min, donc à 5:00.000 elle est false
    vi.setSystemTime(new Date('2025-05-08T12:05:00.000Z'))

    const comment = makeComment({ user_id: 'me', created_at: createdAt })
    render(
      <ul>
        <CommentItem comment={comment} currentUserId="me" />
      </ul>,
    )
    // À 5:00.000, now - created_at = 300000 ms, qui n'est pas < 300000, donc bouton caché
    expect(screen.queryByRole('button', { name: /Modifier/i })).toBeNull()

    vi.useRealTimers()
  })

  it('affiche Modifier à 4:59.999 (juste avant la limite)', () => {
    const createdAt = new Date('2025-05-08T12:00:00.000Z').toISOString()

    // Set time à 4 min 59 sec 999 ms (juste avant le dépassement)
    vi.setSystemTime(new Date('2025-05-08T12:04:59.999Z'))

    const comment = makeComment({ user_id: 'me', created_at: createdAt })
    render(
      <ul>
        <CommentItem comment={comment} currentUserId="me" />
      </ul>,
    )
    // À 4:59.999, now - created_at = 299999 ms, qui est < 300000, donc bouton visible
    expect(screen.getByRole('button', { name: /Modifier/i })).toBeDefined()

    vi.useRealTimers()
  })
})

describe('CommentsSection — a11y structure', () => {
  it('utilise <section aria-label="Commentaires">', async () => {
    const { supabase } = makeSupabaseMock()
    supabase.from = vi.fn().mockReturnValue({
      select: vi.fn().mockReturnThis(),
      eq: vi.fn().mockReturnThis(),
      in: vi.fn().mockReturnThis(),
      order: vi.fn().mockReturnThis(),
      limit: vi.fn().mockReturnThis(),
      then: (resolve: (v: { data: unknown[]; count: number | null }) => void) =>
        Promise.resolve({ data: [], count: 0 }).then(resolve),
    })

    render(<CommentsSection annonceId={42} />)
    await screen.findByRole('status')

    const section = screen.getByRole('region', { name: /Commentaires/i })
    expect(section).toBeDefined()
  })

  it('utilise <ol> pour la liste de commentaires', async () => {
    const comment = makeComment()
    const { supabase } = makeSupabaseMock()
    let callCount = 0
    supabase.from = vi.fn().mockImplementation(() => ({
      select: vi.fn().mockReturnThis(),
      eq: vi.fn().mockReturnThis(),
      in: vi.fn().mockReturnThis(),
      order: vi.fn().mockReturnThis(),
      limit: vi.fn().mockReturnThis(),
      then: (resolve: (v: { data: unknown[] | null; count: number | null }) => void) => {
        callCount++
        if (callCount === 1) return Promise.resolve({ data: null, count: 1 }).then(resolve)
        if (callCount === 2) return Promise.resolve({ data: [comment], count: null }).then(resolve)
        return Promise.resolve({ data: [], count: null }).then(resolve)
      },
    }))

    render(<CommentsSection annonceId={42} />)
    expect(await screen.findByRole('list')).toBeDefined()
    const items = screen.getAllByRole('listitem')
    expect(items.length).toBeGreaterThan(0)
  })
})
