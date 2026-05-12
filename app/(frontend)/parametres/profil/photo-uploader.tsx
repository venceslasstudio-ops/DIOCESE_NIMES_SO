'use client'

import { useCallback, useEffect, useState } from 'react'
import { UserAvatar } from '@/components/user/user-avatar'

interface PhotoUploaderProps {
  currentUrl: string | null
  onUploaded: (url: string) => void
  onRemove: () => void
}

export function PhotoUploader({ currentUrl, onUploaded, onRemove }: PhotoUploaderProps) {
  const [dragOver, setDragOver] = useState(false)
  const [uploading, setUploading] = useState(false)
  const [previewUrl, setPreviewUrl] = useState<string | null>(currentUrl)

  useEffect(() => {
    setPreviewUrl(currentUrl)
  }, [currentUrl])

  const handleFile = useCallback(
    async (file: File) => {
      if (file.size > 3 * 1024 * 1024) {
        console.error('Fichier trop volumineux')
        return
      }
      setUploading(true)
      try {
        const formData = new FormData()
        formData.set('file', file)
        const res = await fetch('/api/profile/photo', { method: 'POST', body: formData })
        if (!res.ok) {
          const data = (await res.json().catch(() => ({ error: 'Erreur' }))) as { error?: string }
          throw new Error(data.error ?? 'Upload échoué')
        }
        const { url } = (await res.json()) as { url: string }
        setPreviewUrl(url)
        onUploaded(url)
      } catch (err) {
        console.error('Upload error:', err)
      } finally {
        setUploading(false)
      }
    },
    [onUploaded],
  )

  const onDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault()
      setDragOver(false)
      const file = e.dataTransfer.files[0]
      if (file) void handleFile(file)
    },
    [handleFile],
  )

  return (
    <div className="flex items-start gap-4">
      <UserAvatar user={{ nom: 'Utilisateur', photoUrl: previewUrl }} size="xl" />

      <div className="flex-1 space-y-3">
        <div
          onDragOver={(e) => {
            e.preventDefault()
            setDragOver(true)
          }}
          onDragLeave={() => {
            setDragOver(false)
          }}
          onDrop={onDrop}
          className={[
            'rounded-xl border-2 border-dashed p-4 text-center transition-colors',
            dragOver
              ? 'border-[var(--color-primary)] bg-[var(--color-primary)]/5'
              : 'border-[var(--color-border)]/40',
          ].join(' ')}
        >
          <input
            id="photo-upload"
            type="file"
            accept="image/jpeg,image/png,image/webp"
            onChange={(e) => {
              const file = e.target.files?.[0]
              if (file) void handleFile(file)
            }}
            className="sr-only"
          />
          <label
            htmlFor="photo-upload"
            className="cursor-pointer text-sm text-[var(--color-text-primary)]/70"
          >
            {uploading ? 'Envoi en cours…' : 'Glisse une photo ici ou clique pour choisir'}
          </label>
          <p className="mt-1 text-xs text-[var(--color-text-primary)]/40">
            JPEG, PNG, WebP — max 3 Mo
          </p>
        </div>

        {previewUrl ? (
          <button
            type="button"
            onClick={() => {
              setPreviewUrl(null)
              onRemove()
            }}
            className="text-xs text-red-500 hover:underline"
          >
            Supprimer la photo
          </button>
        ) : null}
      </div>
    </div>
  )
}
