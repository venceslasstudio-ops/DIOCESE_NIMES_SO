/* eslint-disable @typescript-eslint/no-unsafe-assignment */
import { render, screen, fireEvent, cleanup } from '@testing-library/react'
import { expect, test, describe, vi, beforeEach, afterEach } from 'vitest'
import { CustomAudioPlayer } from '../../../../../components/prier/homelies/custom-audio-player'

// Mock ResizeObserver
class ResizeObserverMock {
  observe() {
    /* mock observe */
  }
  unobserve() {
    /* mock unobserve */
  }
  disconnect() {
    /* mock disconnect */
  }
}
global.ResizeObserver = ResizeObserverMock

// Mock de matchMedia pour Slider Radix s'il y a besoin
Object.defineProperty(window, 'matchMedia', {
  writable: true,
  value: vi.fn().mockImplementation((query) => ({
    matches: false,
    media: query,
    onchange: null,
    addListener: vi.fn(),
    removeListener: vi.fn(),
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
    dispatchEvent: vi.fn(),
  })),
})

describe('CustomAudioPlayer', () => {
  beforeEach(() => {
    // Mock HTMLAudioElement.play and pause
    window.HTMLMediaElement.prototype.play = vi.fn().mockResolvedValue(undefined)
    window.HTMLMediaElement.prototype.pause = vi.fn()
  })

  afterEach(() => {
    cleanup()
  })

  test('render les contrôles correctement', () => {
    render(<CustomAudioPlayer src="test.mp3" />)

    // Bouton de lecture
    expect(screen.getByRole('button', { name: 'Lecture' })).toBeInTheDocument()

    // Barres de progression et volume via role='slider'
    const sliders = screen.getAllByRole('slider')
    expect(sliders.length).toBeGreaterThanOrEqual(1) // Au moins la barre de progression (le volume peut être sur 2 sliders avec Radix)
  })

  test('bascule entre lecture et pause au clic', () => {
    render(<CustomAudioPlayer src="test.mp3" />)

    const playButton = screen.getByRole('button', { name: 'Lecture' })
    expect(playButton).toBeInTheDocument()

    // Clic pour lire
    fireEvent.click(playButton)

    // Le composant ne passera pas immédiatement en 'Pause' dans le state interne
    // car isPlaying dépend de l'événement 'play' émis par <audio>
    // Faisons émettre l'event play par l'audio
    const audioEl = document.querySelector('audio')
    expect(audioEl).toBeInTheDocument()

    fireEvent(audioEl ?? window, new Event('play'))

    // Maintenant le bouton devrait être "Pause"
    const pauseButton = screen.getByRole('button', { name: 'Pause' })
    expect(pauseButton).toBeInTheDocument()
  })

  test('le bouton espace déclenche la lecture/pause', () => {
    render(<CustomAudioPlayer src="test.mp3" />)

    const playMock = vi.spyOn(window.HTMLMediaElement.prototype, 'play')

    fireEvent.keyDown(window, { code: 'Space' })

    expect(playMock).toHaveBeenCalled()
  })

  test('mute/unmute change au clic sur le bouton volume', () => {
    render(<CustomAudioPlayer src="test.mp3" />)
    const audioEl = document.querySelector('audio')

    const muteBtn = screen.getByRole('button', { name: 'Couper le son' })
    expect(muteBtn).toBeInTheDocument()

    fireEvent.click(muteBtn)

    expect(screen.getByRole('button', { name: 'Rétablir le son' })).toBeInTheDocument()
    expect(audioEl?.volume).toBe(0)
  })
})
