import { Html, Body, Container, Text, Button } from '@react-email/components'

export default function ExportQueuedEmail({ jobId }: { jobId: string }) {
  return (
    <Html>
      <Body style={{ fontFamily: 'sans-serif', padding: 20 }}>
        <Container>
          <Text style={{ fontSize: 18, fontWeight: 'bold' }}>
            Export de tes données en préparation
          </Text>
          <Text>
            {
              "Ton export RGPD est en file de traitement (≈ 1 minute). Tu recevras un email dès qu'il sera prêt."
            }
          </Text>
          <Button
            href={`${process.env.NEXT_PUBLIC_SITE_URL ?? ''}/parametres/compte/export/${jobId}`}
            style={{
              backgroundColor: '#2563eb',
              color: '#fff',
              padding: '12px 20px',
              borderRadius: 6,
            }}
          >
            {"Voir l'état de l'export"}
          </Button>
        </Container>
      </Body>
    </Html>
  )
}
