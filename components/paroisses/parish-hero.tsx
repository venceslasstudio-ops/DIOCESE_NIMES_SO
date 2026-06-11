import Image from 'next/image'

import { paroisseSoftColor } from '../../lib/paroisses/colors'

interface ParishHeroProps {
  nom: string
  adresse?: string | null
  photoCouvUrl?: string | null
  couleur?: string | null
  slug?: string | null
}

/**
 * Hero de la page paroisse. Avec photo : image + voile sombre + titre blanc.
 * Sans photo : fond pastel (teinte douce de la paroisse fondue vers le lilas
 * du design) avec titre encre — plus de fallback couleur DB legacy.
 */
export function ParishHero({ nom, adresse, photoCouvUrl, slug }: ParishHeroProps) {
  const hasImage = !!photoCouvUrl
  const soft = paroisseSoftColor(slug) ?? '#eae2f8'

  return (
    <header className="relative overflow-hidden rounded-2xl">
      <div className="relative h-[220px] md:h-[360px]">
        {hasImage ? (
          <>
            <Image
              src={photoCouvUrl}
              alt={`Photo de la paroisse ${nom}`}
              fill
              priority
              className="object-cover object-center"
              sizes="(max-width: 768px) 100vw, 1200px"
            />
            {/* Voile pour le contraste du titre sur photo */}
            <div
              className="absolute inset-0"
              style={{
                background: 'linear-gradient(180deg, transparent 40%, rgba(0,0,0,0.55) 100%)',
              }}
            />
          </>
        ) : (
          <div
            className="absolute inset-0"
            style={{
              background: `linear-gradient(135deg, ${soft} 0%, #f3e8ff 100%)`,
            }}
          />
        )}

        {/* Title */}
        <div className="absolute inset-x-0 bottom-0 p-4 md:p-6">
          <h1
            className="font-display text-2xl font-semibold md:text-4xl"
            style={
              hasImage
                ? { color: '#ffffff', textShadow: '0 2px 8px rgba(0,0,0,0.6)' }
                : { color: 'var(--c-text)' }
            }
          >
            Paroisse {nom}
          </h1>
          {adresse ? (
            <p
              className="mt-1 text-sm md:text-base"
              style={
                hasImage
                  ? { color: 'rgba(255,255,255,0.9)', textShadow: '0 1px 4px rgba(0,0,0,0.6)' }
                  : { color: 'var(--c-text-secondary)' }
              }
            >
              {adresse}
            </p>
          ) : null}
        </div>
      </div>
    </header>
  )
}
