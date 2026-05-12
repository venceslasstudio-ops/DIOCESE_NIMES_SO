'use client'

import React, { memo, useState } from 'react'
import Image from 'next/image'
import { getInitials, getInitialsBgColor } from '@/lib/avatars/initials'
import { SaintAvatar } from './saint-avatar'

export type AvatarSize = 'xs' | 'sm' | 'md' | 'lg' | 'xl' | 'xxl'

const SIZE_MAP: Record<AvatarSize, number> = {
  xs: 24,
  sm: 32,
  md: 40,
  lg: 64,
  xl: 96,
  xxl: 160,
}

interface UserAvatarProps {
  user: {
    nom: string
    photoUrl?: string | null
    photoSaintSlug?: string | null
  }
  size?: AvatarSize
  className?: string
}

function UserAvatarImpl({ user, size = 'md', className = '' }: UserAvatarProps) {
  const [imgError, setImgError] = useState(false)
  const pixelSize = SIZE_MAP[size]
  const initials = getInitials(user.nom)
  const photoUrl = user.photoUrl

  const baseClasses = [
    'relative inline-flex shrink-0 items-center justify-center overflow-hidden rounded-full',
    'bg-gradient-to-br',
    getInitialsBgColor(user.nom),
    className,
  ].join(' ')

  const style = { width: pixelSize, height: pixelSize }

  if (photoUrl && !imgError) {
    return (
      <span className={baseClasses} style={style}>
        <Image
          src={photoUrl}
          alt=""
          width={pixelSize}
          height={pixelSize}
          className="object-cover"
          loading="lazy"
          decoding="async"
          unoptimized
          onError={() => {
            setImgError(true)
          }}
        />
      </span>
    )
  }

  if (user.photoSaintSlug) {
    return <SaintAvatar slug={user.photoSaintSlug} size={size} className={className} />
  }

  return (
    <span className={baseClasses} style={style}>
      <span
        className="font-semibold text-[var(--color-text-primary)]/80"
        style={{ fontSize: Math.max(10, pixelSize * 0.35) }}
      >
        {initials}
      </span>
    </span>
  )
}

export const UserAvatar = memo(UserAvatarImpl)
