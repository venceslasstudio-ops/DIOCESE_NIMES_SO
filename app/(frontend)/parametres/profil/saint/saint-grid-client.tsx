'use client'

import React, { useState } from 'react'
import Image from 'next/image'
import { useRouter } from 'next/navigation'
import type { SaintAvatar } from '@/lib/avatars/types'

interface SaintGridClientProps {
  saints: SaintAvatar[]
  selectedSlug?: string | null
}

export function SaintGridClient({ saints, selectedSlug }: SaintGridClientProps) {
  const router = useRouter()
  const [pendingSlug, setPendingSlug] = useState<string | null>(null)

  function selectSaint(slug: string) {
    setPendingSlug(slug)
    fetch('/api/profile/me', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ photoSaintSlug: slug, photoUrl: null }),
    })
      .then((res) => {
        if (res.ok) {
          router.refresh()
        }
      })
      .catch(() => {
        // silent
      })
      .finally(() => {
        setPendingSlug(null)
      })
  }

  function removeSaint() {
    fetch('/api/profile/me', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ photoSaintSlug: null }),
    })
      .then((res) => {
        if (res.ok) {
          router.refresh()
        }
      })
      .catch(() => {
        // silent
      })
  }

  if (saints.length === 0) {
    return (
      <div className="py-12 text-center" role="status">
        <p className="text-[var(--color-text-primary)]/60">
          Aucun saint ne correspond. Essayez un autre mot ou retirez les filtres.
        </p>
      </div>
    )
  }

  return (
    <>
      <ul
        className="grid grid-cols-3 gap-3 sm:grid-cols-4 lg:grid-cols-6"
        aria-label="Galerie d'avatars saints"
      >
        {saints.map((saint) => {
          const isSelected = selectedSlug === saint.slug
          const isLoading = pendingSlug !== null && pendingSlug === saint.slug
          return (
            <li key={saint.slug}>
              <button
                type="button"
                onClick={() => {
                  selectSaint(saint.slug)
                }}
                aria-pressed={isSelected}
                disabled={pendingSlug !== null}
                aria-label={`Choisir ${saint.nom}, ${saint.descriptionCourte}`}
                className={`group flex w-full flex-col items-center rounded-xl p-2 transition-colors disabled:opacity-50 ${
                  isSelected
                    ? 'bg-[var(--color-primary)]/10 ring-2 ring-[var(--color-primary)]'
                    : 'bg-[var(--color-surface)] hover:bg-[var(--color-primary)]/5'
                }`}
              >
                <span className="relative mb-2 block">
                  <Image
                    src={saint.imageSrc}
                    alt={saint.altText}
                    width={96}
                    height={96}
                    className="rounded-full object-cover"
                    loading="lazy"
                    decoding="async"
                    sizes="(max-width: 640px) 33vw, (max-width: 1024px) 25vw, 16vw"
                  />
                  {isSelected ? (
                    <span className="absolute -top-1 -right-1 flex h-5 w-5 items-center justify-center rounded-full bg-[var(--color-primary)] text-white">
                      <svg
                        className="h-3 w-3"
                        fill="none"
                        viewBox="0 0 24 24"
                        stroke="currentColor"
                        aria-hidden="true"
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth={3}
                          d="M5 13l4 4L19 7"
                        />
                      </svg>
                    </span>
                  ) : null}
                  {isLoading ? (
                    <span className="absolute inset-0 flex items-center justify-center rounded-full bg-black/20">
                      <span className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" />
                    </span>
                  ) : null}
                </span>
                <span className="line-clamp-1 text-center text-xs font-medium text-[var(--color-text-primary)]">
                  {saint.nomCourt}
                </span>
              </button>
            </li>
          )
        })}
      </ul>

      {selectedSlug ? (
        <div className="mt-6 flex justify-center">
          <button
            type="button"
            onClick={removeSaint}
            disabled={pendingSlug !== null}
            className="text-sm text-[var(--color-text-primary)]/50 underline underline-offset-2 transition-colors hover:text-[var(--color-text-primary)]/80 disabled:opacity-50"
          >
            Retirer mon avatar saint
          </button>
        </div>
      ) : null}
    </>
  )
}
