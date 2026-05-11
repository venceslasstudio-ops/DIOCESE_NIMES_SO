'use client'

import React, { memo } from 'react'
import Image from 'next/image'
import { SAINTS_BY_SLUG } from '@/lib/avatars/saints-catalog'
import { getInitials, getInitialsBgColor } from '@/lib/avatars/initials'
import type { AvatarSize } from './user-avatar'

interface SaintAvatarProps {
  slug: string
  size?: AvatarSize
  priority?: boolean
  className?: string
}

const SIZE_MAP: Record<AvatarSize, number> = {
  xs: 24,
  sm: 32,
  md: 40,
  lg: 64,
  xl: 96,
}

function SaintAvatarImpl({
  slug,
  size = 'md',
  priority = false,
  className = '',
}: SaintAvatarProps) {
  const saint = SAINTS_BY_SLUG[slug]
  const pixelSize = SIZE_MAP[size]

  if (!saint) {
    const name = slug.replace(/-/g, ' ')
    const initials = getInitials(name)
    const bg = getInitialsBgColor(name)
    return (
      <span
        className={[
          'relative inline-flex shrink-0 items-center justify-center overflow-hidden rounded-full',
          'bg-gradient-to-br',
          bg,
          className,
        ].join(' ')}
        style={{ width: pixelSize, height: pixelSize }}
      >
        <span
          className="font-semibold text-[var(--color-text-primary)]/80"
          style={{ fontSize: Math.max(10, pixelSize * 0.35) }}
        >
          {initials}
        </span>
      </span>
    )
  }

  return (
    <span
      role="img"
      aria-label={saint.nom}
      className={[
        'relative inline-flex shrink-0 items-center justify-center overflow-hidden rounded-full',
        className,
      ].join(' ')}
      style={{ width: pixelSize, height: pixelSize }}
    >
      <Image
        src={saint.imageSrc}
        alt={saint.altText}
        width={pixelSize}
        height={pixelSize}
        className="object-cover"
        loading={priority ? 'eager' : 'lazy'}
        decoding="async"
        priority={priority}
        sizes={`(max-width: 640px) 33vw, (max-width: 1024px) 25vw, ${String(pixelSize)}px`}
      />
    </span>
  )
}

export const SaintAvatar = memo(SaintAvatarImpl)
