'use client'

// Champ photo du composer : sélection + compression côté client (canvas,
// max 1600 px, WebP — fallback JPEG), aperçu, remplacement et retrait.
// La compression ré-encode l'image, ce qui supprime aussi les métadonnées
// EXIF (géolocalisation…) avant tout envoi au serveur.

import * as React from 'react'

import { Skeleton, Spinner } from '@heroui/react'

import { I } from '@/components/contributeur/icons'
import { Field } from '@/components/contributeur/primitives'

/** État photo du composer — la photo vit hors du draft localStorage. */
export type PhotoState =
  | { kind: 'none' }
  | { kind: 'existing'; id: number; url: string; alt: string }
  | { kind: 'new'; file: File; previewUrl: string }

const MAX_DIMENSION = 1600
const WEBP_QUALITY = 0.82
const JPEG_QUALITY = 0.85

async function loadBitmap(file: File): Promise<ImageBitmap | HTMLImageElement> {
  try {
    return await createImageBitmap(file)
  } catch {
    // Safari < 17 sur certains formats : fallback <img>.
    return await new Promise((resolve, reject) => {
      const url = URL.createObjectURL(file)
      const img = new Image()
      img.onload = () => {
        URL.revokeObjectURL(url)
        resolve(img)
      }
      img.onerror = () => {
        URL.revokeObjectURL(url)
        reject(new Error('format non lisible'))
      }
      img.src = url
    })
  }
}

function toBlob(canvas: HTMLCanvasElement, type: string, quality: number): Promise<Blob | null> {
  return new Promise((resolve) => {
    canvas.toBlob(resolve, type, quality)
  })
}

/**
 * Compresse une image côté client : redimensionne à 1600 px max et ré-encode
 * en WebP (JPEG si le navigateur ne sait pas encoder WebP).
 */
export async function compressImage(file: File): Promise<File> {
  const bitmap = await loadBitmap(file)
  const w = bitmap.width
  const h = bitmap.height
  const scale = Math.min(1, MAX_DIMENSION / Math.max(w, h))
  const canvas = document.createElement('canvas')
  canvas.width = Math.max(1, Math.round(w * scale))
  canvas.height = Math.max(1, Math.round(h * scale))
  const ctx = canvas.getContext('2d')
  if (!ctx) throw new Error('canvas indisponible')
  ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height)
  if ('close' in bitmap) bitmap.close()

  let blob = await toBlob(canvas, 'image/webp', WEBP_QUALITY)
  let ext = 'webp'
  if (blob?.type !== 'image/webp') {
    blob = await toBlob(canvas, 'image/jpeg', JPEG_QUALITY)
    ext = 'jpg'
  }
  if (!blob) throw new Error('encodage impossible')

  const base = file.name.replace(/\.[^.]+$/, '').slice(0, 60) || 'photo'
  return new File([blob], `${base}.${ext}`, { type: blob.type })
}

const fmtSize = (bytes: number): string =>
  bytes >= 1024 * 1024
    ? `${(bytes / 1024 / 1024).toFixed(1)} Mo`
    : `${String(Math.max(1, Math.round(bytes / 1024)))} Ko`

/** Aperçu avec apparition en fondu (transition CSS sur l'opacité). */
const PreviewImage: React.FC<{ src: string; alt: string }> = ({ src, alt }) => {
  const [loaded, setLoaded] = React.useState(false)
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      key={src}
      src={src}
      alt={alt}
      onLoad={() => {
        setLoaded(true)
      }}
      style={{
        display: 'block',
        width: '100%',
        maxHeight: 220,
        objectFit: 'cover',
        opacity: loaded ? 1 : 0,
        transition: 'opacity 300ms ease',
      }}
    />
  )
}

interface PhotoFieldProps {
  label: string
  hint?: string
  photo: PhotoState
  onChange: (next: PhotoState) => void
  error?: string
}

export const PhotoField: React.FC<PhotoFieldProps> = ({
  label,
  hint = 'Optionnel',
  photo,
  onChange,
  error,
}) => {
  const inputRef = React.useRef<HTMLInputElement>(null)
  const [busy, setBusy] = React.useState(false)
  const [localError, setLocalError] = React.useState<string | null>(null)

  // Libère l'object URL de l'aperçu quand la photo change / au démontage.
  const previewUrl = photo.kind === 'new' ? photo.previewUrl : null
  React.useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl)
    }
  }, [previewUrl])

  const onFile = (file: File | undefined) => {
    if (!file) return
    if (!file.type.startsWith('image/')) {
      setLocalError('Choisissez une image (JPEG, PNG, WebP ou HEIC).')
      return
    }
    setLocalError(null)
    setBusy(true)
    compressImage(file)
      .then((compressed) => {
        onChange({ kind: 'new', file: compressed, previewUrl: URL.createObjectURL(compressed) })
      })
      .catch(() => {
        setLocalError('Cette image n’a pas pu être lue. Essayez un autre fichier (JPEG ou PNG).')
      })
      .finally(() => {
        setBusy(false)
      })
  }

  const shownError = error ?? localError ?? undefined
  const src = photo.kind === 'new' ? photo.previewUrl : photo.kind === 'existing' ? photo.url : null

  return (
    <Field label={label} hint={hint} error={shownError}>
      {(a11y) => (
        <div aria-describedby={a11y.errorId}>
          <input
            ref={inputRef}
            type="file"
            accept="image/*"
            style={{ display: 'none' }}
            aria-hidden="true"
            tabIndex={-1}
            onChange={(e) => {
              onFile(e.target.files?.[0])
              e.target.value = ''
            }}
          />

          {busy ? (
            <div
              role="status"
              style={{
                position: 'relative',
                border: '1px solid var(--c-border)',
                borderRadius: 14,
                overflow: 'hidden',
                background: 'var(--c-surface)',
                height: 160,
              }}
            >
              <Skeleton
                animationType="shimmer"
                aria-hidden="true"
                style={{ position: 'absolute', inset: 0, borderRadius: 0 }}
              />
              <div
                style={{
                  position: 'absolute',
                  inset: 0,
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 8,
                  color: 'var(--c-text-muted)',
                  fontSize: 12.5,
                  fontWeight: 500,
                }}
              >
                <Spinner size="sm" color="current" aria-hidden="true" />
                Préparation de la photo…
              </div>
            </div>
          ) : src ? (
            <div
              style={{
                border: '1px solid var(--c-border)',
                borderRadius: 14,
                overflow: 'hidden',
                background: 'var(--c-surface)',
              }}
            >
              <PreviewImage
                src={src}
                alt={photo.kind === 'existing' ? photo.alt : 'Aperçu de la photo choisie'}
              />
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 8,
                  padding: '8px 10px',
                }}
              >
                <span style={{ flex: 1, fontSize: 11, color: 'var(--c-text-muted)' }}>
                  {photo.kind === 'new'
                    ? `${photo.file.name} · ${fmtSize(photo.file.size)} (compressée)`
                    : 'Photo actuelle'}
                </span>
                <button
                  type="button"
                  className="btn btn-secondary"
                  style={{ height: 44, minWidth: 44, padding: '0 14px', fontSize: 12 }}
                  disabled={busy}
                  onClick={() => inputRef.current?.click()}
                >
                  Remplacer
                </button>
                <button
                  type="button"
                  className="btn btn-secondary"
                  style={{ height: 44, minWidth: 44, padding: '0 14px', fontSize: 12 }}
                  aria-label="Retirer la photo"
                  disabled={busy}
                  onClick={() => {
                    onChange({ kind: 'none' })
                    setLocalError(null)
                  }}
                >
                  Retirer
                </button>
              </div>
            </div>
          ) : (
            <button
              id={a11y.id}
              type="button"
              disabled={busy}
              onClick={() => inputRef.current?.click()}
              aria-describedby={a11y.errorId}
              style={{
                width: '100%',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 8,
                padding: '16px 12px',
                borderRadius: 14,
                border: '1.5px dashed var(--c-border)',
                background: 'var(--c-surface-2)',
                color: 'var(--c-text-muted)',
                fontFamily: 'inherit',
                fontSize: 12.5,
                fontWeight: 500,
                cursor: 'pointer',
              }}
            >
              <I.image size={17} aria-hidden="true" />
              Ajouter une photo
            </button>
          )}
        </div>
      )}
    </Field>
  )
}
