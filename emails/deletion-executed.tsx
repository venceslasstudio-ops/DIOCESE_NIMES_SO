import { Html, Body, Container, Text } from '@react-email/components'

export default function DeletionExecutedEmail() {
  return (
    <Html>
      <Body style={{ fontFamily: 'sans-serif', padding: 20 }}>
        <Container>
          <Text style={{ fontSize: 18, fontWeight: 'bold', color: '#dc2626' }}>
            Compte supprimé
          </Text>
          <Text>
            Ton compte a été supprimé. Tes contributions communautaires restent anonymisées sous le
            pseudonyme « Utilisateur supprimé ».
          </Text>
          <Text style={{ fontSize: 12, color: '#666' }}>
            Si tu souhaites revenir, tu peux créer un nouveau compte avec une autre adresse email.
          </Text>
        </Container>
      </Body>
    </Html>
  )
}
