import Image from 'next/image'

interface ParishHeroProps {
  nom: string
  adresse?: string | null
  photoCouvUrl?: string | null
  couleur?: string | null
}

export function ParishHero({ nom, adresse, photoCouvUrl, couleur }: ParishHeroProps) {
  const hasImage = !!photoCouvUrl

  return (
    <header className="relative mx-auto max-w-6xl overflow-hidden rounded-2xl">
      <div className="relative h-[220px] md:h-[360px]">
        {hasImage ? (
          <Image
            src={photoCouvUrl}
            alt={`Photo de la paroisse ${nom}`}
            fill
            priority
            className="object-cover object-center"
            sizes="(max-width: 768px) 100vw, 1200px"
          />
        ) : (
          <div
            className="absolute inset-0"
            style={{
              background: `linear-gradient(135deg, ${couleur ?? 'var(--color-primary)'} 0%, ${darkenColor(couleur) ?? 'var(--color-primary)'} 100%)`,
            }}
          />
        )}

        {/* Gradient overlay for text contrast */}
        <div
          className="absolute inset-0"
          style={{
            background: 'linear-gradient(180deg, transparent 40%, rgba(0,0,0,0.55) 100%)',
          }}
        />

        {/* Title */}
        <div className="absolute inset-x-0 bottom-0 p-4 md:p-6">
          <h1
            className="font-display text-2xl font-semibold text-white md:text-4xl"
            style={{ textShadow: '0 2px 8px rgba(0,0,0,0.6)' }}
          >
            Paroisse {nom}
          </h1>
          {adresse ? (
            <p
              className="mt-1 text-sm text-white/90 md:text-base"
              style={{ textShadow: '0 1px 4px rgba(0,0,0,0.6)' }}
            >
              {adresse}
            </p>
          ) : null}
        </div>
      </div>
    </header>
  )
}

function darkenColor(hex: string | null | undefined): string | null {
  if (!hex) return null
  // Simple darken: mix with black 15%
  const r = parseInt(hex.slice(1, 3), 16)
  const g = parseInt(hex.slice(3, 5), 16)
  const b = parseInt(hex.slice(5, 7), 16)
  if (Number.isNaN(r) || Number.isNaN(g) || Number.isNaN(b)) return null
  const dr = Math.round(r * 0.85)
  const dg = Math.round(g * 0.85)
  const db = Math.round(b * 0.85)
  return `#${dr.toString(16).padStart(2, '0')}${dg.toString(16).padStart(2, '0')}${db.toString(16).padStart(2, '0')}`
}
