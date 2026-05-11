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

import type {
  DigestBaseItem,
  DigestParishGroup,
  DigestRecipient,
  DigestSnapshot,
} from '@/lib/notifications/digest-types'

interface DigestWeekEmailProps {
  snapshot: DigestSnapshot
  recipient: DigestRecipient
  pilotMode?: boolean
  validateUrl?: string
  cancelUrl?: string
}

const HEX_COLOR_RE = /^#[0-9a-fA-F]{6}$/

export const DigestWeekEmail = ({
  snapshot,
  recipient,
  pilotMode,
  validateUrl,
  cancelUrl,
}: DigestWeekEmailProps) => {
  const rawAccent = recipient.paroissePrincipaleCouleur ?? '#7C3AED'
  const accent = HEX_COLOR_RE.test(rawAccent) ? rawAccent : '#7C3AED'
  const parishName = recipient.paroissePrincipaleNom ?? 'Nîmes Sud-Ouest'
  const previewText = pilotMode
    ? `[PILOTE] Cette semaine à ${parishName} — à valider avant 21h00`
    : `Cette semaine à ${parishName} — ${String(snapshot.totalCount)} nouveautés`

  return (
    <Html lang="fr">
      <Head>
        <meta name="color-scheme" content="light dark" />
        <meta name="supported-color-schemes" content="light dark" />
        <style
          dangerouslySetInnerHTML={{
            __html: `
              @media (prefers-color-scheme: dark) {
                .digest-body { background-color: #1a1816 !important; }
                .digest-container { background-color: #1a1816 !important; }
                .digest-hero { background-color: #252320 !important; }
                .digest-section { background-color: #252320 !important; }
                .digest-heading { color: #f3efe9 !important; }
                .digest-paragraph { color: #d9d0c4 !important; }
                .digest-section-title { color: ${accent} !important; }
                .digest-group-title { color: #a89f94 !important; }
                .digest-item-excerpt { color: #d9d0c4 !important; }
                .digest-item-meta { color: #a89f94 !important; }
                .digest-more { color: #a89f94 !important; }
                .digest-footer { color: #a89f94 !important; }
                .digest-hr { border-color: #3b3630 !important; }
                .digest-item-block { border-color: #3b3630 !important; }
              }
            `,
          }}
        />
      </Head>
      <Preview>{previewText}</Preview>
      <Body className="digest-body" style={main}>
        <Container className="digest-container" style={container}>
          {pilotMode ? (
            <Section style={pilotBanner}>
              <Text style={pilotBannerText}>🟡 Version pilote — à valider avant 21h00</Text>
              {validateUrl ? (
                <Button href={validateUrl} style={pilotBtnValidate}>
                  ✅ Valider l&apos;envoi
                </Button>
              ) : null}
              {cancelUrl ? (
                <Button href={cancelUrl} style={pilotBtnCancel}>
                  ❌ Annuler
                </Button>
              ) : null}
            </Section>
          ) : null}
          <Section className="digest-hero" style={{ ...hero, borderTopColor: accent }}>
            <Text style={eyebrow}>{snapshot.weekLabel}</Text>
            <Heading className="digest-heading" style={heading}>
              Votre semaine paroissiale
            </Heading>
            <Text className="digest-paragraph" style={paragraph}>
              Bonjour {recipient.firstName},
            </Text>
            <Text className="digest-paragraph" style={paragraph}>
              Voici les nouvelles de vos paroisses, préparées pour garder le lien avec la
              communauté.
            </Text>
          </Section>

          {renderFlatSection('Vie de la paroisse', snapshot.sections.vieParoisse, accent)}
          {renderGroupedSection('Annonces', snapshot.sections.annoncesNouvelles, accent)}
          {renderGroupedSection('Événements à venir', snapshot.sections.evenementsAVenir, accent)}
          {renderFlatSection('Homélies', snapshot.sections.homeliesPubliees, accent)}
          {renderFlatSection('Missions ouvertes', snapshot.sections.missionsOuvertes, accent)}
          {renderFlatSection('Intentions de prière', snapshot.sections.intentionsRecentes, accent)}

          <Hr className="digest-hr" style={hr} />
          <Text className="digest-footer" style={footer}>
            Adresse postale : Paroisse Nîmes Sud-Ouest, 1 rue de l&apos;Église, 30000 Nîmes
          </Text>
          <Text className="digest-footer" style={footer}>
            <Link href={recipient.unsubscribeUrl ?? ''} style={footerLink}>
              Se désabonner
            </Link>
            {' · '}
            <Link href={recipient.preferencesUrl ?? '/parametres/notifications'} style={footerLink}>
              Préférences notifications
            </Link>
            {' · '}
            <Link href={recipient.legalUrl ?? '/mentions-legales'} style={footerLink}>
              Mentions légales
            </Link>
          </Text>
        </Container>
      </Body>
    </Html>
  )
}

export default DigestWeekEmail

function renderGroupedSection<TItem extends DigestBaseItem>(
  title: string,
  groups: DigestParishGroup<TItem>[],
  accent: string,
) {
  if (groups.length === 0) return null
  return (
    <Section className="digest-section" style={section}>
      <Heading as="h2" className="digest-section-title" style={{ ...sectionTitle, color: accent }}>
        {title}
      </Heading>
      {groups.map((group) => (
        <Section key={group.paroisseSlug} style={groupBlock}>
          <Text className="digest-group-title" style={groupTitle}>
            {group.paroisseNom ?? group.paroisseSlug}
          </Text>
          {group.items.map((item) => renderItem(item, accent))}
          {group.hiddenCount ? (
            <Text className="digest-more" style={moreText}>
              + {group.hiddenCount} autres → voir l&apos;app
            </Text>
          ) : null}
        </Section>
      ))}
    </Section>
  )
}

function renderFlatSection(title: string, items: DigestBaseItem[], accent: string) {
  if (items.length === 0) return null
  return (
    <Section className="digest-section" style={section}>
      <Heading as="h2" className="digest-section-title" style={{ ...sectionTitle, color: accent }}>
        {title}
      </Heading>
      {items.map((item) => renderItem(item, accent))}
    </Section>
  )
}

function renderItem(item: DigestBaseItem, accent: string) {
  return (
    <Section key={`${String(item.id)}-${item.url}`} className="digest-item-block" style={itemBlock}>
      <Text style={itemTitle}>
        <Link href={item.url} style={{ ...itemLink, color: accent }}>
          {item.title}
        </Link>
      </Text>
      <Text className="digest-item-excerpt" style={itemExcerpt}>
        {item.excerpt}
      </Text>
      {item.date ? (
        <Text className="digest-item-meta" style={itemMeta}>
          {new Date(item.date).toLocaleDateString('fr-FR')}
        </Text>
      ) : null}
    </Section>
  )
}

const main: CSSProperties = {
  backgroundColor: '#f8f6f0',
  fontFamily: 'Arial, Helvetica, sans-serif',
}
const container: CSSProperties = {
  margin: '0 auto',
  padding: '32px 16px',
  maxWidth: '600px',
}
const hero: CSSProperties = {
  backgroundColor: '#ffffff',
  borderTop: '4px solid #7C3AED',
  borderRadius: '14px',
  padding: '28px 24px',
  marginBottom: '18px',
}
const eyebrow: CSSProperties = {
  color: '#7a6f64',
  fontSize: '13px',
  letterSpacing: '0.04em',
  textTransform: 'uppercase',
  margin: '0 0 8px',
}
const heading: CSSProperties = {
  color: '#3b3028',
  fontSize: '28px',
  fontWeight: '700',
  margin: '0 0 20px',
}
const paragraph: CSSProperties = {
  color: '#4a3f34',
  fontSize: '16px',
  lineHeight: '1.6',
  margin: '12px 0',
}
const section: CSSProperties = {
  backgroundColor: '#ffffff',
  borderRadius: '14px',
  padding: '22px 24px',
  margin: '0 0 16px',
}
const sectionTitle: CSSProperties = {
  fontSize: '19px',
  lineHeight: '1.3',
  margin: '0 0 14px',
}
const groupBlock: CSSProperties = {
  margin: '0 0 18px',
}
const groupTitle: CSSProperties = {
  color: '#6b5f55',
  fontSize: '13px',
  fontWeight: '700',
  margin: '0 0 8px',
  textTransform: 'uppercase',
}
const itemBlock: CSSProperties = {
  border: '1px solid #eee6dc',
  borderRadius: '10px',
  padding: '14px 16px',
  margin: '0 0 10px',
}
const itemTitle: CSSProperties = {
  fontSize: '16px',
  fontWeight: '700',
  lineHeight: '1.35',
  margin: '0 0 6px',
}
const itemLink: CSSProperties = {
  textDecoration: 'none',
}
const itemExcerpt: CSSProperties = {
  color: '#4a3f34',
  fontSize: '14px',
  lineHeight: '1.55',
  margin: '0 0 6px',
}
const itemMeta: CSSProperties = {
  color: '#8d8177',
  fontSize: '12px',
  margin: '0',
}
const moreText: CSSProperties = {
  color: '#7a6f64',
  fontSize: '14px',
  margin: '8px 0 0',
}
const hr: CSSProperties = { borderColor: '#d9d0c4', margin: '28px 0 16px' }
const footer: CSSProperties = {
  color: '#8d8177',
  fontSize: '12px',
  lineHeight: '1.5',
  textAlign: 'center',
}
const footerLink: CSSProperties = { color: '#6f5bd8', textDecoration: 'underline' }
const pilotBanner: CSSProperties = {
  backgroundColor: '#fef9c3',
  border: '2px solid #eab308',
  borderRadius: '10px',
  padding: '16px 20px',
  marginBottom: '18px',
  textAlign: 'center',
}
const pilotBannerText: CSSProperties = {
  color: '#713f12',
  fontSize: '15px',
  fontWeight: '700',
  margin: '0 0 12px',
}
const pilotBtnValidate: CSSProperties = {
  backgroundColor: '#16a34a',
  color: '#ffffff',
  borderRadius: '6px',
  padding: '10px 20px',
  fontSize: '14px',
  fontWeight: '700',
  textDecoration: 'none',
  display: 'inline-block',
  margin: '0 8px 0 0',
}
const pilotBtnCancel: CSSProperties = {
  backgroundColor: '#dc2626',
  color: '#ffffff',
  borderRadius: '6px',
  padding: '10px 20px',
  fontSize: '14px',
  fontWeight: '700',
  textDecoration: 'none',
  display: 'inline-block',
}
