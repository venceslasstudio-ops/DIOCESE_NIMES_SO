import { type NextRequest, NextResponse } from 'next/server'
import { getPayload } from 'payload'
import config from '@payload-config'

import { getSetting } from '@/lib/payload/getSettings'
import { getEnv } from '@/lib/env'

export const dynamic = 'force-dynamic'

/**
 * GET /api/qr-codes/[code]/poster.pdf
 *
 * Story 6.10 — Affiche imprimable A4 (fallback HTML print-friendly
 * si @react-pdf/renderer n'est pas installé dans l'environnement).
 *
 * Cette route retourne un HTML stylisé pour impression directe A4.
 * Le client peut utiliser Ctrl+P → Enregistrer au format PDF.
 */
export async function GET(req: NextRequest, { params }: { params: Promise<{ code: string }> }) {
  const { code } = await params

  const settings = await getSetting().catch(() => null)
  if (!settings?.qrInvitationsEnabled) {
    return NextResponse.json(
      { error: 'Les invitations QR sont actuellement désactivées.' },
      { status: 410 },
    )
  }

  const payload = await getPayload({ config })
  const { docs } = await payload.find({
    collection: 'invitation-qr-codes',
    where: { code: { equals: code } },
    limit: 1,
    depth: 1,
    overrideAccess: true,
  })
  const qr = docs[0]
  if (!qr) {
    return NextResponse.json({ error: 'QR code introuvable.' }, { status: 404 })
  }

  const env = getEnv()
  const publicUrl = `${env.NEXT_PUBLIC_SITE_URL}/i/${encodeURIComponent(code)}`
  const paroisse = qr.paroisse && typeof qr.paroisse === 'object' ? qr.paroisse : null
  const paroisseNom = paroisse?.nom ?? 'Paroisse Nîmes Sud-Ouest'
  const validFrom = qr.validFrom ? new Date(qr.validFrom).toLocaleDateString('fr-FR') : ''
  const validUntil = qr.validUntil ? new Date(qr.validUntil).toLocaleDateString('fr-FR') : ''

  // Génère un QR via API externe gratuite (fallback)
  const qrImageUrl = `https://api.qrserver.com/v1/create-qr-code/?size=600x600&data=${encodeURIComponent(publicUrl)}`

  const html = `<!DOCTYPE html>
<html lang="fr">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Affiche — ${paroisseNom}</title>
<style>
@page { size: A4 portrait; margin: 0; }
* { box-sizing: border-box; }
body {
  margin: 0;
  padding: 0;
  font-family: Georgia, serif;
  background: #fff;
  color: #1a1a1a;
  width: 210mm;
  height: 297mm;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 20mm;
  text-align: center;
}
.logo {
  font-size: 14pt;
  color: #7A9E7E;
  margin-bottom: 8mm;
  font-weight: bold;
}
.heading {
  font-size: 28pt;
  font-weight: bold;
  margin-bottom: 6mm;
  line-height: 1.2;
}
.qr-wrap {
  width: 140mm;
  height: 140mm;
  margin: 10mm 0;
  display: flex;
  align-items: center;
  justify-content: center;
}
.qr-wrap img {
  width: 100%;
  height: 100%;
  object-fit: contain;
}
.text {
  font-size: 14pt;
  max-width: 160mm;
  line-height: 1.5;
  margin-bottom: 8mm;
}
.meta {
  font-size: 10pt;
  color: #666;
  margin-top: auto;
}
@media print {
  body { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
}
</style>
</head>
<body>
  <div class="logo">${paroisseNom}</div>
  <div class="heading">Rejoins la communauté en ligne !</div>
  <div class="qr-wrap">
    <img src="${qrImageUrl}" alt="QR code invitation">
  </div>
  <div class="text">
    Scanne ce QR code avec ton téléphone pour devenir membre vérifié de la paroisse en quelques secondes.
  </div>
  ${qr.welcomeMessage ? `<div class="text">${escapeHtml(qr.welcomeMessage)}</div>` : ''}
  <div class="meta">
    Valide du ${validFrom} au ${validUntil}<br>
    <small>${publicUrl}</small>
  </div>
  <script>window.onload = () => { setTimeout(() => window.print(), 300); }</script>
</body>
</html>`

  return new NextResponse(html, {
    headers: {
      'Content-Type': 'text/html; charset=utf-8',
      'Cache-Control': 'private, max-age=3600',
    },
  })
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
}
