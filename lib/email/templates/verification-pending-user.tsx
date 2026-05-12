import * as React from 'react'
import {
  Body,
  Container,
  Head,
  Heading,
  Html,
  Preview,
  Section,
  Text,
} from '@react-email/components'

interface Props {
  userName: string
  baseUrl: string
}

export default function VerificationPendingUserEmail({ userName, baseUrl }: Props) {
  return (
    <Html lang="fr">
      <Head />
      <Preview>Ta demande de vérification a bien été reçue</Preview>
      <Body
        style={{
          backgroundColor: '#f9f7f4',
          fontFamily: 'Georgia, serif',
          margin: 0,
        }}
      >
        <Container
          style={{
            maxWidth: '600px',
            margin: '40px auto',
            backgroundColor: '#ffffff',
            borderRadius: '8px',
            overflow: 'hidden',
            padding: '32px 40px',
          }}
        >
          <Section>
            <Heading
              as="h1"
              style={{
                fontFamily: 'Georgia, serif',
                color: '#1a1a1a',
                fontSize: '22px',
                marginTop: 0,
              }}
            >
              Ta demande a bien été reçue
            </Heading>
            <Text style={{ color: '#555', fontSize: '16px', lineHeight: '1.6' }}>
              Bonjour {userName},
            </Text>
            <Text style={{ color: '#555', fontSize: '16px', lineHeight: '1.6' }}>
              Ta demande de vérification de compte a été transmise aux modérateurs de ta paroisse.
              Tu seras notifié dès qu&apos;elle est traitée (généralement dans un délai de 7 jours).
            </Text>
            <Text style={{ color: '#555', fontSize: '16px', lineHeight: '1.6' }}>
              Tu peux suivre l&apos;avancement de ta demande sur la page{' '}
              <a href={`${baseUrl}/parametres/verification`} style={{ color: '#7A9E7E' }}>
                Vérification du compte
              </a>
              .
            </Text>
          </Section>
        </Container>
      </Body>
    </Html>
  )
}
