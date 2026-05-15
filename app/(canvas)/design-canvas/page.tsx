import type { Metadata } from 'next'
import type { ReactNode } from 'react'

import './tokens.css'

import {
  ScreenConnexion,
  ScreenOnboarding1,
  ScreenOnboarding2,
  ScreenOnboarding3,
  ScreenOnboarding4,
  ScreenOffline,
  Screen404,
  ScreenAccueil,
  ScreenAnnonces,
  ScreenAnnonceDetail,
  ScreenVieParoisse,
} from './screens-1'
import { ScreenPrier, ScreenHomelies, ScreenHomelieDetail, ScreenIntentions } from './screens-2'
import {
  ScreenCommunauteHub,
  ScreenCalendrier,
  ScreenCalendrierMois,
  ScreenEvenement,
  ScreenGroupes,
  ScreenGroupeDetail,
  ScreenBenevolat,
  ScreenPetitesAnnonces,
} from './screens-3'
import {
  ScreenMessagerie,
  ScreenThread,
  ScreenNotifications,
  ScreenParametres,
  ScreenProfil,
  ScreenNotifPrefs,
  ScreenApparence,
  ScreenConfidentialite,
  ScreenVerification,
} from './screens-4'
import {
  ScreenDemarches,
  ScreenDemarcheDetail,
  ScreenVeilleObseques,
  ScreenEquipe,
  ScreenEquipeProfil,
  ScreenDons,
  ScreenParoisse,
  ScreenRecherche,
  ScreenNewsletter,
} from './screens-5'

export const metadata: Metadata = {
  title: 'Cloud Canvas — Nîmes Sud-Ouest design preview',
  description:
    'Aperçu pixel-perfect des 41 écrans mobiles générés par Claude Design pour la webapp de l’ensemble paroissial Nîmes Sud-Ouest.',
  robots: { index: false, follow: false },
}

interface ArtboardProps {
  id: string
  label: string
  children: ReactNode
}

const Artboard = ({ id, label, children }: ArtboardProps) => (
  <div className="canvas-artboard" id={id}>
    <div className="canvas-label">{label}</div>
    <div className="canvas-frame">{children}</div>
  </div>
)

interface SectionProps {
  id: string
  title: string
  subtitle?: string
  children: ReactNode
}

const Section = ({ id, title, subtitle, children }: SectionProps) => (
  <section className="canvas-section" id={id}>
    <h2 className="canvas-section-title">{title}</h2>
    {subtitle && <p className="canvas-section-subtitle">{subtitle}</p>}
    <div className="canvas-grid">{children}</div>
  </section>
)

export default function CloudCanvasPage() {
  return (
    <div className="cloud-canvas">
      <header className="canvas-header">
        <div>
          <h1 className="canvas-title">Cloud Canvas — Nîmes Sud-Ouest</h1>
          <p className="canvas-subtitle">
            41 écrans mobiles · pixel-perfect port du livrable Claude Design · 360×780 chacun.
          </p>
        </div>
      </header>

      <Section id="foundation" title="Foundation" subtitle="Auth · Onboarding · Offline · 404">
        <Artboard id="connexion" label="/connexion">
          <ScreenConnexion />
        </Artboard>
        <Artboard id="onb-1" label="Onboarding · Valeur">
          <ScreenOnboarding1 />
        </Artboard>
        <Artboard id="onb-2" label="Onboarding · Paroisse">
          <ScreenOnboarding2 />
        </Artboard>
        <Artboard id="onb-3" label="Onboarding · Notifs">
          <ScreenOnboarding3 />
        </Artboard>
        <Artboard id="onb-4" label="Onboarding · Légal">
          <ScreenOnboarding4 />
        </Artboard>
        <Artboard id="offline" label="/offline">
          <ScreenOffline />
        </Artboard>
        <Artboard id="404" label="/404">
          <Screen404 />
        </Artboard>
      </Section>

      <Section id="home" title="Accueil & Annonces" subtitle="Epic 7 · Epic 2">
        <Artboard id="accueil" label="/ Accueil">
          <ScreenAccueil />
        </Artboard>
        <Artboard id="annonces" label="/annonces">
          <ScreenAnnonces />
        </Artboard>
        <Artboard id="annonce-d" label="/annonces/[slug]">
          <ScreenAnnonceDetail />
        </Artboard>
        <Artboard id="vie-paroisse" label="/vie-paroisse">
          <ScreenVieParoisse />
        </Artboard>
      </Section>

      <Section id="prier" title="Prier" subtitle="Epic 3 · AELF, homélies, intentions">
        <Artboard id="prier" label="/prier">
          <ScreenPrier />
        </Artboard>
        <Artboard id="homelies" label="/prier/homelies">
          <ScreenHomelies />
        </Artboard>
        <Artboard id="homelie-d" label="/prier/homelies/[slug]">
          <ScreenHomelieDetail />
        </Artboard>
        <Artboard id="intentions" label="/prier/intentions">
          <ScreenIntentions />
        </Artboard>
      </Section>

      <Section
        id="communaute"
        title="Communauté"
        subtitle="Epic 4 · Calendrier, groupes, missions, annonces"
      >
        <Artboard id="hub" label="/communaute">
          <ScreenCommunauteHub />
        </Artboard>
        <Artboard id="cal-agenda" label="Calendrier · Agenda">
          <ScreenCalendrier />
        </Artboard>
        <Artboard id="cal-mois" label="Calendrier · Mois">
          <ScreenCalendrierMois />
        </Artboard>
        <Artboard id="event-d" label="Événement · détail">
          <ScreenEvenement />
        </Artboard>
        <Artboard id="groupes" label="/communaute/groupes">
          <ScreenGroupes />
        </Artboard>
        <Artboard id="groupe-d" label="Groupe · détail">
          <ScreenGroupeDetail />
        </Artboard>
        <Artboard id="benevolat" label="/communaute/benevolat">
          <ScreenBenevolat />
        </Artboard>
        <Artboard id="petites" label="Petites annonces">
          <ScreenPetitesAnnonces />
        </Artboard>
      </Section>

      <Section id="messages" title="Messagerie & Notifications" subtitle="Epic 4 · Epic 5">
        <Artboard id="inbox" label="/messagerie">
          <ScreenMessagerie />
        </Artboard>
        <Artboard id="thread" label="Conversation">
          <ScreenThread />
        </Artboard>
        <Artboard id="notifs" label="/notifications">
          <ScreenNotifications />
        </Artboard>
      </Section>

      <Section
        id="parametres"
        title="Paramètres"
        subtitle="Epic 6 · Profil, prefs, confidentialité"
      >
        <Artboard id="hub-prm" label="/parametres">
          <ScreenParametres />
        </Artboard>
        <Artboard id="profil" label="Profil">
          <ScreenProfil />
        </Artboard>
        <Artboard id="notif-prefs" label="Notifications">
          <ScreenNotifPrefs />
        </Artboard>
        <Artboard id="apparence" label="Apparence">
          <ScreenApparence />
        </Artboard>
        <Artboard id="confid" label="Confidentialité">
          <ScreenConfidentialite />
        </Artboard>
        <Artboard id="verif" label="Vérification">
          <ScreenVerification />
        </Artboard>
      </Section>

      <Section
        id="services"
        title="Démarches, équipe, dons, urgence"
        subtitle="Epic 7 · Epic 8 · Epic 9"
      >
        <Artboard id="demarches" label="/demarches">
          <ScreenDemarches />
        </Artboard>
        <Artboard id="demarche-d" label="Démarche · Baptême">
          <ScreenDemarcheDetail />
        </Artboard>
        <Artboard id="urgence" label="/veille-obseques · URGENT">
          <ScreenVeilleObseques />
        </Artboard>
        <Artboard id="equipe" label="/equipe">
          <ScreenEquipe />
        </Artboard>
        <Artboard id="equipe-d" label="Équipe · profil">
          <ScreenEquipeProfil />
        </Artboard>
        <Artboard id="dons" label="/dons">
          <ScreenDons />
        </Artboard>
      </Section>

      <Section id="public" title="Pages publiques" subtitle="SEO · Recherche · Newsletter">
        <Artboard id="paroisse" label="/paroisses/bethleem">
          <ScreenParoisse />
        </Artboard>
        <Artboard id="recherche" label="/recherche">
          <ScreenRecherche />
        </Artboard>
        <Artboard id="newsletter" label="/newsletter">
          <ScreenNewsletter />
        </Artboard>
      </Section>
    </div>
  )
}
