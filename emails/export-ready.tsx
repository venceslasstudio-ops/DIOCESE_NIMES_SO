import { Html, Body, Container, Text, Button } from '@react-email/components'

export default function ExportReadyEmail({
  jobId,
  expiresAt,
}: {
  jobId: string
  expiresAt: string
}) {
  return (
    <Html>
      <Body style={{ fontFamily: 'sans-serif', padding: 20 }}>
        <Container>
          <Text style={{ fontSize: 18, fontWeight: 'bold' }}>Tes données sont prêtes</Text>
          <Text>Ton export RGPD est disponible. Télécharge-le avant le {expiresAt}.</Text>
          <Button
            href={`${process.env.NEXT_PUBLIC_SITE_URL ?? ''}/parametres/compte/export/${jobId}`}
            style={{
              backgroundColor: '#16a34a',
              color: '#fff',
              padding: '12px 20px',
              borderRadius: 6,
            }}
          >
            {"Télécharger l'export"}
          </Button>
        </Container>
      </Body>
    </Html>
  )
}
