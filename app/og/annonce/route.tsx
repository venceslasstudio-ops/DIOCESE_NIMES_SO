import { ImageResponse } from 'next/og'
import { getPayload } from '../../../lib/payload/getPayloadHMR'

export const runtime = 'nodejs'

// Slugs autorisés pour la paroisse (whitelist)
const PAROISSE_SLUGS = new Set([
  'bethleem',
  'notre-dame-des-enfants',
  'caissargues',
  'saint-pierre',
  'saint-cesaire',
])

// Couleurs des paroisses (fallback si pas de couleur en DB)
const PAROISSE_COLORS: Record<string, string> = {
  bethleem: '#7A9E7E',
  'notre-dame-des-enfants': '#79A9A0',
  caissargues: '#4A634D',
  'saint-pierre': '#6B8F71',
  'saint-cesaire': '#5B8A8B',
}

function clamp(str: string, max: number): string {
  return str.length > max ? `${str.slice(0, max)}…` : str
}

async function loadPlayfairFont(): Promise<ArrayBuffer | null> {
  try {
    const res = await fetch(
      'https://fonts.gstatic.com/s/playfairdisplay/v37/nuFvD-vYSZviVYUb_rj3ij__anPXJzDwcbmjWBN2PKdFvUDQZNLo_U2r.woff',
    )
    if (!res.ok) return null
    return await res.arrayBuffer()
  } catch {
    return null
  }
}

export async function GET(req: Request): Promise<Response> {
  const { searchParams } = new URL(req.url)
  const slug = searchParams.get('slug')

  if (!slug) {
    return new Response('Missing slug', { status: 400 })
  }

  let titre = 'Annonce paroissiale'
  let paroisseNom = 'Paroisses Nîmes Sud-Ouest'
  let paroisseColor = '#7A9E7E'

  try {
    const payload = await getPayload()
    const result = await payload.find({
      collection: 'annonces',
      where: {
        and: [
          { slug: { equals: slug } },
          { statut: { equals: 'published' } },
        ],
      },
      depth: 1,
      limit: 1,
      overrideAccess: false,
    })

    const annonce = result.docs[0]
    if (annonce) {
      // clamp — aucun HTML dans le JSX OG
      titre = clamp(annonce.titre, 80)
      const p = typeof annonce.paroisse !== 'number' ? annonce.paroisse : null
      if (p) {
        paroisseNom = clamp(p.nom, 50)
        // Slug whitelist
        if (PAROISSE_SLUGS.has(p.slug)) {
          paroisseColor = p.couleur ?? PAROISSE_COLORS[p.slug] ?? '#7A9E7E'
        }
      }
    }
  } catch {
    // Si erreur DB, on génère une image générique
  }

  const font = await loadPlayfairFont()

  const options: ConstructorParameters<typeof ImageResponse>[1] = {
    width: 1200,
    height: 630,
    ...(font
      ? {
          fonts: [
            {
              name: 'Playfair Display',
              data: font,
              style: 'normal',
              weight: 400,
            },
          ],
        }
      : {}),
  }

  return new ImageResponse(
    (
      <div
        style={{
          width: '1200px',
          height: '630px',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          background: 'linear-gradient(135deg, #181C19 0%, #2C3B31 60%, #1a2a1e 100%)',
          padding: '64px',
          position: 'relative',
        }}
      >
        {/* Overlay dégradé décoratif */}
        <div
          style={{
            position: 'absolute',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            background: `radial-gradient(ellipse at top right, ${paroisseColor}40 0%, transparent 60%)`,
            display: 'flex',
          }}
        />

        {/* Pastille paroisse */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '10px',
            marginBottom: '32px',
          }}
        >
          <div
            style={{
              width: '14px',
              height: '14px',
              borderRadius: '50%',
              background: paroisseColor,
              flexShrink: 0,
            }}
          />
          <span
            style={{
              fontFamily: font ? 'Playfair Display' : 'serif',
              fontSize: '20px',
              color: '#E1E5DF',
              opacity: 0.85,
              letterSpacing: '0.04em',
            }}
          >
            {paroisseNom}
          </span>
        </div>

        {/* Titre */}
        <div
          style={{
            fontFamily: font ? 'Playfair Display' : 'serif',
            fontSize: titre.length > 50 ? '42px' : '54px',
            fontWeight: 400,
            color: '#E1E5DF',
            textAlign: 'center',
            lineHeight: 1.25,
            maxWidth: '900px',
            letterSpacing: '-0.02em',
          }}
        >
          {titre}
        </div>

        {/* Footer */}
        <div
          style={{
            position: 'absolute',
            bottom: '40px',
            display: 'flex',
            alignItems: 'center',
            gap: '12px',
          }}
        >
          <div
            style={{
              width: '6px',
              height: '6px',
              borderRadius: '50%',
              background: paroisseColor,
            }}
          />
          <span
            style={{
              fontSize: '16px',
              color: '#7A9E7E',
              fontFamily: 'sans-serif',
              letterSpacing: '0.06em',
            }}
          >
            nimes-sud.catholique.fr
          </span>
          <div
            style={{
              width: '6px',
              height: '6px',
              borderRadius: '50%',
              background: paroisseColor,
            }}
          />
        </div>
      </div>
    ),
    options,
  )
}
