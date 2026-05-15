import {
  Body,
  Button,
  Container,
  Head,
  Heading,
  Hr,
  Html,
  Link,
  Preview,
  Section,
  Text,
} from '@react-email/components'
import React, { type CSSProperties } from 'react'

interface NewsletterConfirmEmailProps {
  prenom?: string
  confirmUrl: string
  unsubscribeUrl: string
}

export const NewsletterConfirmEmail = ({
  prenom,
  confirmUrl,
  unsubscribeUrl,
}: NewsletterConfirmEmailProps) => {
  const greeting = prenom ? `Bonjour ${prenom},` : 'Bonjour,'

  return (
    <Html lang="fr">
      <Head>
        <meta name="color-scheme" content="light dark" />
        <meta name="supported-color-schemes" content="light dark" />
        <style
          dangerouslySetInnerHTML={{
            __html: `
              @media (prefers-color-scheme: dark) {
                .nl-body { background-color: #1a1816 !important; }
                .nl-container { background-color: #252320 !important; }
                .nl-heading { color: #f3efe9 !important; }
                .nl-text { color: #d9d0c4 !important; }
                .nl-footer { color: #a89f94 !important; }
                .nl-hr { border-color: #3b3630 !important; }
              }
            `,
          }}
        />
      </Head>
      <Preview>Confirme ton inscription à la newsletter Nîmes Sud-Ouest</Preview>
      <Body className="nl-body" style={main}>
        <Container className="nl-container" style={container}>
          <Section style={hero}>
            <Text style={eyebrow}>Paroisse Nîmes Sud-Ouest</Text>
            <Heading className="nl-heading" style={heading}>
              Confirme ton inscription
            </Heading>
            <Text className="nl-text" style={paragraph}>
              {greeting}
            </Text>
            <Text className="nl-text" style={paragraph}>
              Tu as demandé à recevoir la newsletter de la Paroisse Nîmes Sud-Ouest. Clique sur le
              bouton ci-dessous pour confirmer ton inscription.
            </Text>
            <Button href={confirmUrl} style={button}>
              Je confirme mon inscription
            </Button>
          </Section>

          <Section style={rgpdSection}>
            <Text className="nl-text" style={rgpdText}>
              En confirmant, tu acceptes de recevoir nos communications paroissiales. Tu pourras te
              désabonner à tout moment en un clic.
            </Text>
            <Text className="nl-text" style={rgpdText}>
              Ce lien est valable 24 heures. Si tu n&apos;es pas à l&apos;origine de cette demande,
              ignore simplement cet email.
            </Text>
          </Section>

          <Hr className="nl-hr" style={hr} />

          <Text className="nl-footer" style={footer}>
            Adresse postale : Paroisse Nîmes Sud-Ouest, 1 rue de l&apos;Église, 30000 Nîmes
          </Text>
          <Text className="nl-footer" style={footer}>
            <Link href={unsubscribeUrl} style={footerLink}>
              Ne pas s&apos;inscrire
            </Link>
            {' · '}
            <Link href="https://nimes-sud.catholique.fr/mentions-legales" style={footerLink}>
              Mentions légales
            </Link>
          </Text>
        </Container>
      </Body>
    </Html>
  )
}

export default NewsletterConfirmEmail

const main: CSSProperties = {
  backgroundColor: '#f8f6f0',
  fontFamily: 'Arial, Helvetica, sans-serif',
}
const container: CSSProperties = {
  margin: '0 auto',
  padding: '32px 16px',
  maxWidth: '560px',
  backgroundColor: '#ffffff',
  borderRadius: '14px',
}
const hero: CSSProperties = {
  padding: '8px 24px 0',
}
const eyebrow: CSSProperties = {
  color: '#7a6f64',
  fontSize: '12px',
  letterSpacing: '0.06em',
  textTransform: 'uppercase',
  margin: '0 0 12px',
}
const heading: CSSProperties = {
  color: '#3b3028',
  fontSize: '26px',
  fontWeight: '700',
  margin: '0 0 20px',
}
const paragraph: CSSProperties = {
  color: '#4a3f34',
  fontSize: '16px',
  lineHeight: '1.6',
  margin: '12px 0',
}
const button: CSSProperties = {
  backgroundColor: '#7C3AED',
  borderRadius: '8px',
  color: '#ffffff',
  display: 'block',
  fontSize: '17px',
  fontWeight: '700',
  padding: '14px 24px',
  textAlign: 'center',
  textDecoration: 'none',
  margin: '28px auto',
  maxWidth: '320px',
}
const rgpdSection: CSSProperties = {
  backgroundColor: '#f8f6f0',
  borderRadius: '10px',
  padding: '16px 20px',
  margin: '8px 24px 24px',
}
const rgpdText: CSSProperties = {
  color: '#6b5f55',
  fontSize: '13px',
  lineHeight: '1.55',
  margin: '4px 0',
}
const hr: CSSProperties = { borderColor: '#d9d0c4', margin: '8px 0 16px' }
const footer: CSSProperties = {
  color: '#8d8177',
  fontSize: '12px',
  lineHeight: '1.5',
  textAlign: 'center',
  margin: '4px 0',
}
const footerLink: CSSProperties = { color: '#6f5bd8', textDecoration: 'underline' }
