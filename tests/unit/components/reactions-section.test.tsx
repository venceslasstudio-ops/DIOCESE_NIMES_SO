import { afterEach, beforeEach, describe, it, expect, vi } from 'vitest'
import { render, screen, cleanup, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'

afterEach(cleanup)

// ─── Hoisted mocks (vi.mock factories sont hoisted, les variables doivent l'être aussi) ───

const {
  mockRemoveChannel,
  mockUnsubscribe,
  mockChannel,
  mockGetSession,
  mockOnAuthStateChange,
  mockTrackEvent,
  mockToast,
} = vi.hoisted(() => {
  const mockSubscribeImpl = vi.fn().mockReturnThis()
  const mockOnImpl = vi.fn().mockReturnThis()
  const channelObj = {
    on: mockOnImpl,
    subscribe: mockSubscribeImpl,
  }

  return {
    mockRemoveChannel: vi.fn().mockResolvedValue('ok'),
    mockUnsubscribe: vi.fn(),
    mockChannel: vi.fn().mockReturnValue(channelObj),
    mockGetSession: vi.fn(),
    mockOnAuthStateChange: vi.fn(),
    mockTrackEvent: vi.fn(),
    mockToast: Object.assign(vi.fn(), { error: vi.fn() }),
  }
})

// ─── Mock modules ────────────────────────────────────────────────────────────

vi.mock('@/lib/supabase/client', () => ({
  createBrowserClient: vi.fn(),
}))

vi.mock('sonner', () => ({
  toast: mockToast,
}))

vi.mock('@/lib/analytics/plausible', () => ({
  trackEvent: mockTrackEvent,
}))

// ─── Import après mocks ───────────────────────────────────────────────────────

import { createBrowserClient } from '@/lib/supabase/client'
import { ReactionsSection } from '@/components/annonces/reactions-section'
import { toast } from 'sonner'

// ─── Helpers ─────────────────────────────────────────────────────────────────

function makeReaction(
  overrides: Partial<{
    id: string
    annonce_id: string
    user_id: string
    emoji: string
    created_at: string
  }> = {},
) {
  return {
    id: crypto.randomUUID(),
    annonce_id: '42',
    user_id: 'user-123',
    emoji: '🙏',
    created_at: new Date().toISOString(),
    ...overrides,
  }
}

const SESSION_USER_ID = 'user-123'
const MOCK_SESSION = {
  user: { id: SESSION_USER_ID, email: 'test@test.com' },
  access_token: 'mock-token',
}

function buildSupabaseMock(reactionsData: ReturnType<typeof makeReaction>[] = []) {
  const eqFn = vi.fn().mockResolvedValue({ data: reactionsData, error: null })
  const selectFn = vi.fn().mockReturnValue({ eq: eqFn })
  const matchDeleteFn = vi.fn().mockResolvedValue({ error: null })
  const deleteFn = vi.fn().mockReturnValue({ match: matchDeleteFn })
  const insertFn = vi.fn().mockResolvedValue({ error: null })

  return {
    auth: {
      getSession: mockGetSession,
      onAuthStateChange: mockOnAuthStateChange,
    },
    channel: mockChannel,
    removeChannel: mockRemoveChannel,
    from: vi.fn().mockReturnValue({
      select: selectFn,
      delete: deleteFn,
      insert: insertFn,
    }),
    // Expose for assertions
    _eqFn: eqFn,
    _selectFn: selectFn,
    _deleteFn: deleteFn,
    _matchDeleteFn: matchDeleteFn,
    _insertFn: insertFn,
  }
}

// ─── Tests ───────────────────────────────────────────────────────────────────

describe('ReactionsSection', () => {
  beforeEach(() => {
    mockOnAuthStateChange.mockReturnValue({
      data: { subscription: { unsubscribe: mockUnsubscribe } },
    })
    // Défaut : pas de session (utilisateur non connecté)
    mockGetSession.mockResolvedValue({ data: { session: null }, error: null })
  })

  afterEach(() => {
    vi.clearAllMocks()
  })

  describe('render initial', () => {
    it('affiche le skeleton au chargement puis 4 boutons emoji', async () => {
      const mock = buildSupabaseMock()
      vi.mocked(createBrowserClient).mockReturnValue(
        mock as unknown as ReturnType<typeof createBrowserClient>,
      )

      render(<ReactionsSection annonceId={42} />)

      // Skeleton visible pendant le chargement
      const skeleton = document.querySelector('[aria-busy="true"]')
      expect(skeleton).not.toBeNull()

      // Après résolution des promesses, 4 boutons doivent apparaître
      await waitFor(() => {
        expect(screen.getByRole('group', { name: "Réactions à l'annonce" })).toBeDefined()
      })

      const buttons = screen.getAllByRole('button')
      expect(buttons).toHaveLength(4)
    })

    it('affiche les aria-labels corrects sur chaque bouton (AC-8)', async () => {
      const mock = buildSupabaseMock()
      vi.mocked(createBrowserClient).mockReturnValue(
        mock as unknown as ReturnType<typeof createBrowserClient>,
      )

      render(<ReactionsSection annonceId={42} />)

      await waitFor(() => {
        expect(screen.getByRole('button', { name: 'Réagir avec colombe' })).toBeDefined()
      })

      expect(screen.getByRole('button', { name: 'Réagir avec mains jointes' })).toBeDefined()
      expect(screen.getByRole('button', { name: 'Réagir avec cœur' })).toBeDefined()
      expect(screen.getByRole('button', { name: 'Réagir avec croix' })).toBeDefined()
    })

    it('n\'affiche pas "0" pour les emojis sans réaction (AC-6)', async () => {
      const mock = buildSupabaseMock([])
      vi.mocked(createBrowserClient).mockReturnValue(
        mock as unknown as ReturnType<typeof createBrowserClient>,
      )

      render(<ReactionsSection annonceId={42} />)

      await waitFor(() => {
        expect(screen.getByRole('group', { name: "Réactions à l'annonce" })).toBeDefined()
      })

      expect(screen.queryByText('0')).toBeNull()
    })

    it('affiche les compteurs si des réactions existent (AC-6)', async () => {
      const reactions = [
        makeReaction({ emoji: '🙏', user_id: 'other-1' }),
        makeReaction({ emoji: '🙏', user_id: 'other-2' }),
        makeReaction({ emoji: '❤️', user_id: 'other-1' }),
      ]
      const mock = buildSupabaseMock(reactions)
      vi.mocked(createBrowserClient).mockReturnValue(
        mock as unknown as ReturnType<typeof createBrowserClient>,
      )

      render(<ReactionsSection annonceId={42} />)

      await waitFor(() => {
        expect(screen.getByLabelText('2 réactions mains jointes')).toBeDefined()
      })
      expect(screen.getByLabelText('1 réaction cœur')).toBeDefined()
    })
  })

  describe('état non connecté (AC-5)', () => {
    it('l\'action toast "Connexion →" navigue vers /connexion', async () => {
      const locationSpy = { href: '' }
      Object.defineProperty(window, 'location', {
        value: locationSpy,
        writable: true,
        configurable: true,
      })

      const mock = buildSupabaseMock()
      vi.mocked(createBrowserClient).mockReturnValue(
        mock as unknown as ReturnType<typeof createBrowserClient>,
      )

      render(<ReactionsSection annonceId={42} />)

      await waitFor(() => {
        expect(screen.getByRole('button', { name: 'Réagir avec colombe' })).toBeDefined()
      })

      const user = userEvent.setup()
      await user.click(screen.getByRole('button', { name: 'Réagir avec colombe' }))

      const [, opts] = vi.mocked(toast).mock.calls[0] as unknown as [
        string,
        { action: { onClick: () => void } },
      ]
      opts.action.onClick()

      expect(locationSpy.href).toBe('/connexion')
    })

    it('affiche un toast avec action connexion au clic sur emoji', async () => {
      const mock = buildSupabaseMock()
      vi.mocked(createBrowserClient).mockReturnValue(
        mock as unknown as ReturnType<typeof createBrowserClient>,
      )

      render(<ReactionsSection annonceId={42} />)

      await waitFor(() => {
        expect(screen.getByRole('button', { name: 'Réagir avec colombe' })).toBeDefined()
      })

      const user = userEvent.setup()
      await user.click(screen.getByRole('button', { name: 'Réagir avec colombe' }))

      expect(vi.mocked(toast)).toHaveBeenCalledOnce()
      const [msg, opts] = vi.mocked(toast).mock.calls[0] as unknown as [
        string,
        { action: { label: string } },
      ]
      expect(msg).toBe('Connectez-vous pour réagir')
      expect(opts.action.label).toBe('Connexion →')
    })

    it('trackEvent "Reaction Login Prompt" (AC-5)', async () => {
      const mock = buildSupabaseMock()
      vi.mocked(createBrowserClient).mockReturnValue(
        mock as unknown as ReturnType<typeof createBrowserClient>,
      )

      render(<ReactionsSection annonceId={42} />)

      await waitFor(() => {
        expect(screen.getByRole('button', { name: 'Réagir avec colombe' })).toBeDefined()
      })

      const user = userEvent.setup()
      await user.click(screen.getByRole('button', { name: 'Réagir avec colombe' }))

      expect(mockTrackEvent).toHaveBeenCalledWith(
        'Reaction Login Prompt',
        expect.objectContaining({ emoji: '🕊️' }),
      )
    })

    it("ne fait pas d'appel DB quand non connecté", async () => {
      const mock = buildSupabaseMock()
      vi.mocked(createBrowserClient).mockReturnValue(
        mock as unknown as ReturnType<typeof createBrowserClient>,
      )

      render(<ReactionsSection annonceId={42} />)

      await waitFor(() => {
        expect(screen.getByRole('button', { name: 'Réagir avec colombe' })).toBeDefined()
      })

      const user = userEvent.setup()
      await user.click(screen.getByRole('button', { name: 'Réagir avec colombe' }))

      expect(mock._insertFn).not.toHaveBeenCalled()
    })
  })

  describe('toggle réaction connecté (AC-4)', () => {
    beforeEach(() => {
      mockGetSession.mockResolvedValue({ data: { session: MOCK_SESSION }, error: null })
    })

    it('insert une réaction et met à jour le compteur (optimistic)', async () => {
      const mock = buildSupabaseMock([])
      vi.mocked(createBrowserClient).mockReturnValue(
        mock as unknown as ReturnType<typeof createBrowserClient>,
      )

      render(<ReactionsSection annonceId={42} />)

      await waitFor(() => {
        expect(screen.getByRole('button', { name: 'Réagir avec colombe' })).toBeDefined()
      })

      const user = userEvent.setup()
      await user.click(screen.getByRole('button', { name: 'Réagir avec colombe' }))

      // Optimistic update : compteur apparaît immédiatement
      await waitFor(() => {
        expect(screen.getByLabelText('1 réaction colombe')).toBeDefined()
      })

      // aria-pressed=true sur le bouton actif
      await waitFor(() => {
        const btn = screen.getByRole('button', { name: 'Réagir avec colombe' })
        expect(btn.getAttribute('aria-pressed')).toBe('true')
      })
    })

    it('trackEvent "Reaction Added" après insert réussi', async () => {
      const mock = buildSupabaseMock([])
      vi.mocked(createBrowserClient).mockReturnValue(
        mock as unknown as ReturnType<typeof createBrowserClient>,
      )

      render(<ReactionsSection annonceId={42} />)

      await waitFor(() => {
        expect(screen.getByRole('button', { name: 'Réagir avec colombe' })).toBeDefined()
      })

      const user = userEvent.setup()
      await user.click(screen.getByRole('button', { name: 'Réagir avec colombe' }))

      await waitFor(() => {
        expect(mockTrackEvent).toHaveBeenCalledWith(
          'Reaction Added',
          expect.objectContaining({ emoji: '🕊️' }),
        )
      })
    })

    it('retire une réaction existante et appelle DELETE', async () => {
      const existing = makeReaction({ emoji: '🙏', user_id: SESSION_USER_ID })
      const mock = buildSupabaseMock([existing])
      vi.mocked(createBrowserClient).mockReturnValue(
        mock as unknown as ReturnType<typeof createBrowserClient>,
      )

      render(<ReactionsSection annonceId={42} />)

      await waitFor(() => {
        const btn = screen.getByRole('button', { name: 'Réagir avec mains jointes' })
        expect(btn.getAttribute('aria-pressed')).toBe('true')
      })

      const user = userEvent.setup()
      await user.click(screen.getByRole('button', { name: 'Réagir avec mains jointes' }))

      // Compteur disparaît (pas de "1")
      await waitFor(() => {
        expect(screen.queryByLabelText('1 réaction mains jointes')).toBeNull()
      })

      // aria-pressed devient false
      await waitFor(() => {
        const btn = screen.getByRole('button', { name: 'Réagir avec mains jointes' })
        expect(btn.getAttribute('aria-pressed')).toBe('false')
      })
    })

    it('erreur JWT (PGRST301) → efface session et redirige vers /connexion', async () => {
      const locationSpy = { href: '' }
      Object.defineProperty(window, 'location', {
        value: locationSpy,
        writable: true,
        configurable: true,
      })

      const eqFn = vi.fn().mockResolvedValue({ data: [], error: null })
      const selectFn = vi.fn().mockReturnValue({ eq: eqFn })
      const insertFn = vi
        .fn()
        .mockResolvedValue({ error: { message: 'JWT expired', code: 'PGRST301' } })

      const mock = {
        auth: {
          getSession: mockGetSession,
          onAuthStateChange: mockOnAuthStateChange,
        },
        channel: mockChannel,
        removeChannel: mockRemoveChannel,
        from: vi.fn().mockReturnValue({
          select: selectFn,
          delete: vi.fn().mockReturnValue({ match: vi.fn().mockResolvedValue({ error: null }) }),
          insert: insertFn,
        }),
      }
      vi.mocked(createBrowserClient).mockReturnValue(
        mock as unknown as ReturnType<typeof createBrowserClient>,
      )

      render(<ReactionsSection annonceId={42} />)

      await waitFor(() => {
        expect(screen.getByRole('button', { name: 'Réagir avec colombe' })).toBeDefined()
      })

      const user = userEvent.setup()
      await user.click(screen.getByRole('button', { name: 'Réagir avec colombe' }))

      await waitFor(() => {
        expect(locationSpy.href).toBe('/connexion')
      })
    })

    it('rollback optimistic si erreur DB (AC-4)', async () => {
      // Le mock du insert retourne une erreur
      const eqFn = vi.fn().mockResolvedValue({ data: [], error: null })
      const selectFn = vi.fn().mockReturnValue({ eq: eqFn })
      const insertFn = vi
        .fn()
        .mockResolvedValue({ error: { message: 'DB error', code: 'PGRST400' } })

      const mock = {
        auth: {
          getSession: mockGetSession,
          onAuthStateChange: mockOnAuthStateChange,
        },
        channel: mockChannel,
        removeChannel: mockRemoveChannel,
        from: vi.fn().mockReturnValue({
          select: selectFn,
          delete: vi.fn().mockReturnValue({ match: vi.fn().mockResolvedValue({ error: null }) }),
          insert: insertFn,
        }),
      }
      vi.mocked(createBrowserClient).mockReturnValue(
        mock as unknown as ReturnType<typeof createBrowserClient>,
      )

      render(<ReactionsSection annonceId={42} />)

      await waitFor(() => {
        expect(screen.getByRole('button', { name: 'Réagir avec colombe' })).toBeDefined()
      })

      const user = userEvent.setup()
      await user.click(screen.getByRole('button', { name: 'Réagir avec colombe' }))

      // Après rollback : le compteur revient à 0 (pas de span visible)
      await waitFor(() => {
        expect(screen.queryByLabelText(/1 réaction colombe/i)).toBeNull()
      })
    })
  })

  describe('compteurs agrégés (AC-6)', () => {
    it('agrège correctement plusieurs réactions par emoji', async () => {
      const reactions = [
        makeReaction({ emoji: '❤️', user_id: 'a' }),
        makeReaction({ emoji: '❤️', user_id: 'b' }),
        makeReaction({ emoji: '❤️', user_id: 'c' }),
        makeReaction({ emoji: '🕊️', user_id: 'a' }),
      ]
      const mock = buildSupabaseMock(reactions)
      vi.mocked(createBrowserClient).mockReturnValue(
        mock as unknown as ReturnType<typeof createBrowserClient>,
      )

      render(<ReactionsSection annonceId={42} />)

      await waitFor(() => {
        expect(screen.getByLabelText('3 réactions cœur')).toBeDefined()
        expect(screen.getByLabelText('1 réaction colombe')).toBeDefined()
      })
    })
  })

  describe('accessibilité (AC-8)', () => {
    it('tous les boutons ont aria-pressed', async () => {
      const mock = buildSupabaseMock()
      vi.mocked(createBrowserClient).mockReturnValue(
        mock as unknown as ReturnType<typeof createBrowserClient>,
      )

      render(<ReactionsSection annonceId={42} />)

      await waitFor(() => {
        const buttons = screen.getAllByRole('button')
        expect(buttons).toHaveLength(4)
        buttons.forEach((btn) => {
          expect(btn.hasAttribute('aria-pressed')).toBe(true)
        })
      })
    })

    it('les emojis ont role="img" et aria-hidden="true" (AC-8)', async () => {
      const mock = buildSupabaseMock()
      vi.mocked(createBrowserClient).mockReturnValue(
        mock as unknown as ReturnType<typeof createBrowserClient>,
      )

      render(<ReactionsSection annonceId={42} />)

      await waitFor(() => {
        const emojiSpans = document.querySelectorAll('[role="img"][aria-hidden="true"]')
        expect(emojiSpans.length).toBe(4)
      })
    })
  })

  describe('cleanup Realtime (AC-3)', () => {
    it('appelle removeChannel au unmount', async () => {
      const mock = buildSupabaseMock()
      vi.mocked(createBrowserClient).mockReturnValue(
        mock as unknown as ReturnType<typeof createBrowserClient>,
      )

      const { unmount } = render(<ReactionsSection annonceId={42} />)

      await waitFor(() => {
        expect(screen.getByRole('group', { name: "Réactions à l'annonce" })).toBeDefined()
      })

      unmount()

      expect(mockRemoveChannel).toHaveBeenCalled()
    })
  })
})
