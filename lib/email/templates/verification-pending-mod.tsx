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
  userEmail: string
  paroisseNom: string
  baseUrl: string
}

export default function VerificationPendingModEmail({ userEmail, paroisseNom, baseUrl }: Props) {
  return (
    <Html lang="fr">
      <Head />
      <Preview>Nouvelle demande de vérification</Preview>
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
              Nouvelle demande de vérification
            </Heading>
            <Text style={{ color: '#555', fontSize: '16px', lineHeight: '1.6' }}>
              <strong>{userEmail}</strong> a demandé la vérification de son compte pour la paroisse{' '}
              <strong>{paroisseNom}</strong>.
            </Text>
            <Text style={{ color: '#555', fontSize: '16px', lineHeight: '1.6' }}>
              Tu peux traiter cette demande depuis le{' '}
              <a href={`${baseUrl}/admin/moderation?tab=comptes`} style={{ color: '#7A9E7E' }}>
                tableau de modération
              </a>
              .
            </Text>
          </Section>
        </Container>
      </Body>
    </Html>
  )
}
