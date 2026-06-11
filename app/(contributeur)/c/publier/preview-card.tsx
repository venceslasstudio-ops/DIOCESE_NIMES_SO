'use client'

import * as React from 'react'

import { I } from '@/components/contributeur/icons'
import { ParishChip } from '@/components/contributeur/primitives'

import {
  CATEGORIES_ANNONCE,
  CATEGORIES_EVENEMENT,
  CATEGORIES_GROUPE,
  CATEGORIES_MISSION,
  TYPES_VIE_PAROISSE,
  chipSlugFor,
  formatDateFr,
  labelOf,
  type ParoisseLite,
  type TypeContenu,
} from './config'
import type { FormValues } from './fields'

interface PreviewCardProps {
  type: TypeContenu
  values: FormValues
  paroisses: ParoisseLite[]
}

const str = (v: unknown): string => (typeof v === 'string' ? v.trim() : '')

const excerpt = (text: string, max = 220): string => {
  const flat = text.replace(/\s*\n+\s*/g, ' ').trim()
  return flat.length > max ? `${flat.slice(0, max).trimEnd()}…` : flat
}

/** « Marie Dupont » → « Marie D. » quand la famille n'a pas donné son accord. */
const anonymise = (nom: string): string => {
  const parts = nom.split(/\s+/)
  if (parts.length < 2) return nom
  return `${parts[0]} ${(parts[parts.length - 1] ?? '').charAt(0).toUpperCase()}.`
}

const Placeholder: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <span style={{ color: 'var(--c-text-mute2)', fontStyle: 'italic', fontWeight: 400 }}>
    {children}
  </span>
)

/**
 * Aperçu fidèle (approximation propre) de la carte telle qu'elle apparaîtra
 * côté paroissien : titre display, extrait, chip paroisse, date FR.
 */
export const PreviewCard: React.FC<PreviewCardProps> = ({ type, values, paroisses }) => {
  const selectedIds = Array.isArray(values.paroisses)
    ? values.paroisses
    : str(values.paroisse)
      ? [str(values.paroisse)]
      : []
  const selectedParoisses = paroisses.filter((p) => selectedIds.includes(String(p.id)))

  const categorie =
    type === 'annonce'
      ? labelOf(CATEGORIES_ANNONCE, str(values.categorie))
      : type === 'evenement'
        ? labelOf(CATEGORIES_EVENEMENT, str(values.categorie))
        : type === 'mission'
          ? labelOf(CATEGORIES_MISSION, str(values.categoriemission))
          : type === 'groupe'
            ? labelOf(CATEGORIES_GROUPE, str(values.categorieGroupe))
            : labelOf(TYPES_VIE_PAROISSE, str(values.type))

  let titre = str(values.titre) || str(values.nom)
  if (type === 'vie-paroisse') {
    const nom = str(values.nomPrincipal)
    const affiche =
      values.consentementPublication === false || values.consentementPublication === 'false'
        ? anonymise(nom)
        : nom
    const second = str(values.nomSecondaire)
    titre = nom
      ? str(values.type) === 'mariage' && second
        ? `${affiche} & ${second}`
        : affiche
      : ''
  }

  const dateRaw =
    type === 'evenement'
      ? str(values.dateDebut)
      : type === 'vie-paroisse'
        ? str(values.dateEvenement)
        : str(values.dateDebut)
  const dateLine = dateRaw ? formatDateFr(dateRaw, type !== 'vie-paroisse') : ''
  const lieu = str(values.lieu)

  const body = excerpt(str(values.contenu) || str(values.description))
  const responsable = str(values.responsableNom)
  const urgent = values.urgence === 'urgente'

  return (
    <div style={{ padding: '16px 16px 0' }}>
      <div className="micro" style={{ color: 'var(--c-text-muted)', marginBottom: 10 }}>
        Aperçu paroissien
      </div>

      <div className="surface" style={{ borderRadius: 16, padding: 16 }}>
        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', alignItems: 'center' }}>
          {selectedParoisses.length > 0 ? (
            selectedParoisses.map((p) => {
              const chip = chipSlugFor(p.slug)
              return chip ? (
                <ParishChip key={p.id} slug={chip} />
              ) : (
                <span key={p.id} className="chip">
                  {p.nomCourt ?? p.nom}
                </span>
              )
            })
          ) : (
            <span className="chip outline">Paroisse à choisir</span>
          )}
          {categorie ? <span className="chip">{categorie}</span> : null}
          {urgent ? <span className="chip warn">Urgent</span> : null}
        </div>

        <h2
          style={{
            fontFamily: 'var(--ff-display)',
            fontSize: 21,
            fontWeight: 600,
            letterSpacing: '-0.02em',
            lineHeight: 1.15,
            margin: '12px 0 0',
          }}
        >
          {titre || <Placeholder>Votre titre apparaîtra ici</Placeholder>}
        </h2>

        {dateLine || lieu ? (
          <div
            style={{
              display: 'flex',
              flexDirection: 'column',
              gap: 5,
              marginTop: 10,
              fontSize: 12.5,
              color: 'var(--c-text-muted)',
            }}
          >
            {dateLine ? (
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 7 }}>
                <I.calendar size={14} /> {dateLine}
              </span>
            ) : null}
            {lieu ? (
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 7 }}>
                <I.mapPin size={14} /> {lieu}
              </span>
            ) : null}
          </div>
        ) : null}

        <p
          style={{
            margin: '10px 0 0',
            fontSize: 13.5,
            lineHeight: 1.55,
            color: body ? 'var(--c-secondary)' : 'var(--c-text-mute2)',
            fontStyle: body ? 'normal' : 'italic',
          }}
        >
          {body ||
            (type === 'groupe'
              ? 'La description du groupe apparaîtra ici.'
              : 'Votre texte apparaîtra ici, comme dans le fil de la paroisse.')}
        </p>

        {type === 'groupe' && responsable ? (
          <div
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 7,
              marginTop: 10,
              fontSize: 12.5,
              color: 'var(--c-text-muted)',
            }}
          >
            <I.user size={14} /> Contact : {responsable}
          </div>
        ) : null}
      </div>

      <p className="body-sm" style={{ margin: '10px 2px 0', fontSize: 12 }}>
        Aperçu indicatif : la mise en page exacte peut varier légèrement selon les écrans.
      </p>
    </div>
  )
}
