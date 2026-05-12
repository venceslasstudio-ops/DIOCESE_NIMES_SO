import { Html, Body, Container, Text } from '@react-email/components'

export default function DeletionExpiredEmail() {
  return (
    <Html>
      <Body style={{ fontFamily: 'sans-serif', padding: 20 }}>
        <Container>
          <Text style={{ fontSize: 18, fontWeight: 'bold' }}>Demande de suppression expirée</Text>
          <Text>
            {
              "Ta demande de suppression n'a pas été confirmée dans les 24h. Elle a donc été annulée automatiquement."
            }
          </Text>
          <Text>
            Si tu souhaites toujours supprimer ton compte, tu peux refaire une demande depuis les
            paramètres.
          </Text>
        </Container>
      </Body>
    </Html>
  )
}
