'use client'

import { useState } from 'react'
import Link from 'next/link'

interface StaticMapProps {
  lat: number
  lng: number
  nom: string
}

function buildStaticMapUrl(lat: number, lng: number): string {
  return `https://staticmap.openstreetmap.de/staticmap.php?center=${String(lat)},${String(lng)}&zoom=15&size=600x300&markers=${String(lat)},${String(lng)},red-pushpin`
}

function buildGoogleMapsUrl(lat: number, lng: number, nom: string): string {
  const dest = encodeURIComponent(`${String(lat)},${String(lng)} (${nom})`)
  return `https://www.google.com/maps/dir/?api=1&destination=${dest}`
}

export function ParishStaticMap({ lat, lng, nom }: StaticMapProps) {
  const [error, setError] = useState(false)
  const mapUrl = buildStaticMapUrl(lat, lng)
  const directionsUrl = buildGoogleMapsUrl(lat, lng, nom)

  if (error) {
    return (
      <div className="bg-muted flex h-[200px] flex-col items-center justify-center rounded-xl px-4 text-center md:h-[300px]">
        <p className="text-muted-foreground text-sm">Carte indisponible</p>
        <Link
          href={directionsUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="text-primary mt-2 text-sm font-medium underline underline-offset-2 hover:no-underline"
        >
          Voir sur Google Maps
        </Link>
      </div>
    )
  }

  return (
    <div className="group relative overflow-hidden rounded-xl">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={mapUrl}
        alt={`Carte d'accès à la paroisse ${nom}`}
        className="h-[200px] w-full object-cover md:h-[300px]"
        loading="lazy"
        onError={() => {
          setError(true)
        }}
      />
      <div className="absolute inset-0 flex items-end justify-end p-4">
        <Link
          href={directionsUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="bg-card text-card-foreground hover:bg-accent focus-visible:ring-ring inline-flex items-center rounded-lg px-3 py-2 text-sm font-medium shadow-sm transition-colors focus:outline-none focus-visible:ring-2"
          aria-label={`Itinéraire vers ${nom}`}
        >
          Itinéraire
        </Link>
      </div>
    </div>
  )
}
