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
  motifRefus: string
  baseUrl: string
}

export default function VerificationRejectedEmail({ userName, motifRefus, baseUrl }: Props) {
  return (
    <Html lang="fr">
      <Head />
      <Preview>Ta demande de vérification a été refusée</Preview>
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
              Ta demande de vérification a été refusée
            </Heading>
            <Text style={{ color: '#555', fontSize: '16px', lineHeight: '1.6' }}>
              Bonjour {userName},
            </Text>
            <Text style={{ color: '#555', fontSize: '16px', lineHeight: '1.6' }}>
              Ta demande de vérification a été examinée et refusée pour le motif suivant :
            </Text>
            <Text
              style={{
                backgroundColor: '#f9f7f4',
                borderRadius: '6px',
                padding: '16px 20px',
                color: '#333',
                fontSize: '15px',
                fontStyle: 'italic',
              }}
            >
              {motifRefus}
            </Text>
            <Text style={{ color: '#555', fontSize: '16px', lineHeight: '1.6' }}>
              Tu peux corriger les informations et refaire une demande après un délai de 48 heures.
            </Text>
            <Text style={{ color: '#555', fontSize: '16px', lineHeight: '1.6' }}>
              Si tu as des questions, contacte un modérateur via{' '}
              <a href={`${baseUrl}/parametres/verification`} style={{ color: '#7A9E7E' }}>
                la page de vérification
              </a>
              .
            </Text>
          </Section>
        </Container>
      </Body>
    </Html>
  )
}
