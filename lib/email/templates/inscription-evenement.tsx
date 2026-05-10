import * as React from 'react'
import {
  Body,
  Button,
  Container,
  Head,
  Heading,
  Hr,
  Html,
  Img,
  Link,
  Preview,
  Section,
  Text,
  Font,
} from '@react-email/components'
import { format } from 'date-fns'
import { fr } from 'date-fns/locale'

interface Props {
  userName: string
  evenementTitre: string
  evenementSlug: string
  evenementDateDebut: string // ISO
  evenementLieu?: string | null
  adultes: number
  enfants?: number | null
  paroisseNom: string
  cancelLink: string
  baseUrl: string
  logoUrl?: string | null
}

export default function InscriptionEvenementEmail(props: Props) {
  const dateFormatted = format(new Date(props.evenementDateDebut), "EEEE d MMMM yyyy 'à' HH'h'mm", {
    locale: fr,
  })

  const adultesCount = props.adultes
  const enfantsCount = props.enfants ?? 0

  return (
    <Html lang="fr">
      <Head>
        <Font
          fontFamily="Playfair Display"
          fallbackFontFamily="Georgia"
          webFont={{
            url: 'https://fonts.gstatic.com/s/playfairdisplay/v37/nuFvD-vYSZviVYUb_rj3ij__anPXJzI.woff2',
            format: 'woff2',
          }}
          fontWeight={700}
          fontStyle="normal"
        />
      </Head>
      <Preview>Confirmation d&apos;inscription — {props.evenementTitre}</Preview>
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
          }}
        >
          {/* Header */}
          <Section
            style={{
              backgroundColor: '#7A9E7E',
              padding: '24px',
              textAlign: 'center',
            }}
          >
            {props.logoUrl ? (
              <Img
                src={props.logoUrl}
                alt="Logo"
                width={80}
                height={80}
                style={{
                  margin: '0 auto 12px',
                  borderRadius: '8px',
                  display: 'block',
                }}
              />
            ) : null}
            <Heading
              style={{
                color: '#ffffff',
                fontFamily: 'Playfair Display, Georgia, serif',
                margin: 0,
                fontSize: '22px',
              }}
            >
              Paroisses Nîmes Sud-Ouest
            </Heading>
          </Section>

          {/* Bandeau confirmation */}
          <Section
            style={{
              backgroundColor: '#E8F5E9',
              borderTop: '3px solid #4CAF50',
              padding: '14px 24px',
              textAlign: 'center',
            }}
          >
            <Text
              style={{
                margin: 0,
                color: '#1B5E20',
                fontSize: '16px',
                fontWeight: 'bold',
              }}
            >
              ✅ Votre inscription est confirmée
            </Text>
          </Section>

          {/* Body */}
          <Section style={{ padding: '32px 40px' }}>
            <Heading
              as="h2"
              style={{
                fontFamily: 'Playfair Display, Georgia, serif',
                color: '#1a1a1a',
                fontSize: '24px',
                marginTop: 0,
              }}
            >
              {props.evenementTitre}
            </Heading>
            <Text style={{ color: '#555', fontSize: '16px', lineHeight: '1.6' }}>
              Bonjour {props.userName},
            </Text>
            <Text style={{ color: '#555', fontSize: '16px', lineHeight: '1.6' }}>
              Voici le récapitulatif de votre inscription :
            </Text>

            <Section
              style={{
                backgroundColor: '#f9f7f4',
                borderRadius: '6px',
                padding: '16px 20px',
                margin: '16px 0',
              }}
            >
              <Text
                style={{
                  margin: '4px 0',
                  color: '#333',
                  fontSize: '15px',
                }}
              >
                📅 {dateFormatted}
              </Text>
              {props.evenementLieu ? (
                <Text
                  style={{
                    margin: '4px 0',
                    color: '#333',
                    fontSize: '15px',
                  }}
                >
                  📍 {props.evenementLieu}
                </Text>
              ) : null}
              <Text
                style={{
                  margin: '4px 0',
                  color: '#333',
                  fontSize: '15px',
                }}
              >
                👥 {String(adultesCount)} adulte{adultesCount > 1 ? 's' : ''}
                {enfantsCount > 0
                  ? ` + ${String(enfantsCount)} enfant${enfantsCount > 1 ? 's' : ''}`
                  : ''}
              </Text>
            </Section>

            <Button
              href={`${props.baseUrl}/communaute/calendrier/${props.evenementSlug}`}
              style={{
                backgroundColor: '#7A9E7E',
                color: '#ffffff',
                borderRadius: '6px',
                padding: '12px 24px',
                fontSize: '16px',
                fontWeight: 'bold',
                textDecoration: 'none',
                display: 'inline-block',
                marginTop: '16px',
              }}
            >
              Voir l&apos;événement
            </Button>
          </Section>

          <Hr />

          <Section style={{ padding: '16px 40px 32px' }}>
            <Button
              href={props.cancelLink}
              style={{
                backgroundColor: '#ffffff',
                color: '#7A9E7E',
                borderRadius: '6px',
                padding: '10px 20px',
                fontSize: '14px',
                fontWeight: 'bold',
                textDecoration: 'none',
                display: 'inline-block',
                border: '2px solid #7A9E7E',
                marginBottom: '12px',
              }}
            >
              Annuler mon inscription
            </Button>
            <Text style={{ fontSize: '13px', color: '#888' }}>Ce lien est valable 7 jours.</Text>
            <Text style={{ fontSize: '12px', color: '#aaa', marginTop: '8px' }}>
              {props.paroisseNom} —{' '}
              <Link href={`${props.baseUrl}/mentions-legales`} style={{ color: '#aaa' }}>
                Mentions légales
              </Link>
            </Text>
          </Section>
        </Container>
      </Body>
    </Html>
  )
}
