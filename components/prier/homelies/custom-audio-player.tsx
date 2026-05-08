'use client'

import * as React from 'react'
import { Play, Pause, Volume2, VolumeX } from 'lucide-react'
import { Slider } from '../../ui/slider'
import { trackEvent } from '../../../lib/analytics/plausible'

interface Props {
  src: string
  homelieSlug?: string
}

function formatTime(seconds: number) {
  if (isNaN(seconds) || seconds < 0) return '00:00'
  const m = Math.floor(seconds / 60)
  const s = Math.floor(seconds % 60)
  return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`
}

export function CustomAudioPlayer({ src, homelieSlug }: Props) {
  const audioRef = React.useRef<HTMLAudioElement>(null)
  const [isPlaying, setIsPlaying] = React.useState(false)
  const [currentTime, setCurrentTime] = React.useState(0)
  const [duration, setDuration] = React.useState(0)
  const [volume, setVolume] = React.useState(1)
  const [isMuted, setIsMuted] = React.useState(false)

  // Gestion Play/Pause
  const togglePlayPause = React.useCallback(() => {
    if (!audioRef.current) return
    if (isPlaying) {
      audioRef.current.pause()
    } else {
      if (homelieSlug) {
        trackEvent('Audio Play', { homelieSlug })
      }
      audioRef.current.play().catch((err: unknown) => {
        console.error('Lecture impossible:', err)
      })
    }
  }, [isPlaying, homelieSlug])

  React.useEffect(() => {
    const audio = audioRef.current
    if (!audio) return

    const handleTimeUpdate = () => {
      setCurrentTime(audio.currentTime)
    }
    const handleLoadedMetadata = () => {
      setDuration(audio.duration)
    }
    const handlePlay = () => {
      setIsPlaying(true)
    }
    const handlePause = () => {
      setIsPlaying(false)
    }
    const handleEnded = () => {
      setIsPlaying(false)
    }

    audio.addEventListener('timeupdate', handleTimeUpdate)
    audio.addEventListener('loadedmetadata', handleLoadedMetadata)
    audio.addEventListener('play', handlePlay)
    audio.addEventListener('pause', handlePause)
    audio.addEventListener('ended', handleEnded)

    return () => {
      audio.removeEventListener('timeupdate', handleTimeUpdate)
      audio.removeEventListener('loadedmetadata', handleLoadedMetadata)
      audio.removeEventListener('play', handlePlay)
      audio.removeEventListener('pause', handlePause)
      audio.removeEventListener('ended', handleEnded)
    }
  }, [])

  React.useEffect(() => {
    const audio = audioRef.current
    if (audio) {
      audio.volume = isMuted ? 0 : volume
    }
  }, [volume, isMuted])

  // Raccourcis clavier (Barre espace pour Play/Pause)
  React.useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'Space') {
        // Empêcher le scroll uniquement si le focus n'est pas sur un input/textarea
        const target = e.target as HTMLElement
        if (target.tagName !== 'INPUT' && target.tagName !== 'TEXTAREA') {
          e.preventDefault()
          togglePlayPause()
        }
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => {
      window.removeEventListener('keydown', handleKeyDown)
    }
  }, [togglePlayPause])

  return (
    <div className="bg-surface/50 border-primary/10 flex w-full flex-col gap-4 rounded-xl border p-4 shadow-sm">
      <audio ref={audioRef} src={src} preload="metadata">
        <track kind="captions" />
      </audio>

      <div className="flex items-center gap-4">
        {/* Bouton Play/Pause */}
        <button
          type="button"
          aria-label={isPlaying ? 'Pause' : 'Lecture'}
          className="bg-primary text-primary-foreground hover:bg-primary/90 focus-visible:ring-ring flex h-12 w-12 flex-shrink-0 items-center justify-center rounded-full transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2"
          onClick={togglePlayPause}
        >
          {isPlaying ? (
            <Pause className="h-5 w-5 fill-current" aria-hidden="true" />
          ) : (
            <Play className="ml-1 h-5 w-5 fill-current" aria-hidden="true" />
          )}
        </button>

        {/* Barre de progression */}
        <div className="flex flex-1 flex-col gap-1">
          <Slider
            aria-label="Barre de progression"
            value={[currentTime]}
            max={duration || 100}
            step={1}
            onValueChange={(vals) => {
              const val = vals[0]
              if (val !== undefined && audioRef.current) {
                audioRef.current.currentTime = val
                setCurrentTime(val)
              }
            }}
          />
          <div
            className="text-muted-foreground flex justify-between text-xs font-medium"
            aria-hidden="true"
          >
            <span>{formatTime(currentTime)}</span>
            <span>{formatTime(duration)}</span>
          </div>
        </div>

        {/* Bouton Volume */}
        <div className="group hidden items-center gap-2 sm:flex">
          <button
            type="button"
            aria-label={isMuted ? 'Rétablir le son' : 'Couper le son'}
            className="text-muted-foreground hover:text-foreground focus-visible:ring-ring flex-shrink-0 rounded-sm p-1 focus:outline-none focus-visible:ring-2"
            onClick={() => {
              setIsMuted((m) => !m)
            }}
          >
            {isMuted || volume === 0 ? (
              <VolumeX className="h-5 w-5" aria-hidden="true" />
            ) : (
              <Volume2 className="h-5 w-5" aria-hidden="true" />
            )}
          </button>
          <div className="w-20 opacity-0 transition-opacity group-hover:opacity-100 focus-within:opacity-100">
            <Slider
              aria-label="Volume"
              value={[isMuted ? 0 : volume]}
              max={1}
              step={0.01}
              onValueChange={(vals) => {
                const val = vals[0]
                if (val !== undefined) {
                  setIsMuted(false)
                  setVolume(val)
                }
              }}
            />
          </div>
        </div>
      </div>
    </div>
  )
}
