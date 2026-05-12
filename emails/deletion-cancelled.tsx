import { Html, Body, Container, Text } from '@react-email/components'

export default function DeletionCancelledEmail() {
  return (
    <Html>
      <Body style={{ fontFamily: 'sans-serif', padding: 20 }}>
        <Container>
          <Text style={{ fontSize: 18, fontWeight: 'bold' }}>Suppression annulée</Text>
          <Text>
            Ta demande de suppression de compte a été annulée. Ton compte et tes données restent
            actifs.
          </Text>
        </Container>
      </Body>
    </Html>
  )
}
