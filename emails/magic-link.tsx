import {
  Body,
  Button,
  Container,
  Head,
  Heading,
  Hr,
  Html,
  Preview,
  Section,
  Text,
} from '@react-email/components'

interface MagicLinkEmailProps {
  url: string
  userName?: string
}

export const MagicLinkEmail = ({ url, userName }: MagicLinkEmailProps) => (
  <Html lang="fr">
    <Head />
    <Preview>Votre lien de connexion — Paroisse Nîmes Sud-Ouest</Preview>
    <Body style={main}>
      <Container style={container}>
        <Heading style={heading}>Connexion à la plateforme paroissiale</Heading>
        <Text style={paragraph}>{userName ? `Bonjour ${userName},` : 'Bonjour,'}</Text>
        <Text style={paragraph}>
          Cliquez sur le bouton ci-dessous pour vous connecter. Ce lien est valable 10 minutes.
        </Text>
        <Section style={buttonContainer}>
          <Button style={button} href={url}>
            Se connecter
          </Button>
        </Section>
        <Text style={paragraph}>Si vous n&apos;avez pas demandé ce lien, ignorez cet email.</Text>
        <Hr style={hr} />
        <Text style={footer}>Paroisse Nîmes Sud-Ouest — nimes-sud.catholique.fr</Text>
      </Container>
    </Body>
  </Html>
)

export default MagicLinkEmail

const main: React.CSSProperties = {
  backgroundColor: '#f8f6f0',
  fontFamily: 'Georgia, serif',
}
const container: React.CSSProperties = {
  margin: '0 auto',
  padding: '40px 20px',
  maxWidth: '560px',
}
const heading: React.CSSProperties = {
  color: '#3b3028',
  fontSize: '22px',
  fontWeight: '600',
  marginBottom: '24px',
}
const paragraph: React.CSSProperties = {
  color: '#4a3f34',
  fontSize: '16px',
  lineHeight: '1.6',
  margin: '12px 0',
}
const buttonContainer: React.CSSProperties = { textAlign: 'center', margin: '28px 0' }
const button: React.CSSProperties = {
  backgroundColor: '#08294A',
  borderRadius: '8px',
  color: '#fff',
  fontSize: '16px',
  fontWeight: '600',
  padding: '14px 32px',
  textDecoration: 'none',
}
const hr: React.CSSProperties = { borderColor: '#d9d0c4', margin: '32px 0 16px' }
const footer: React.CSSProperties = { color: '#9e9080', fontSize: '12px', textAlign: 'center' }
