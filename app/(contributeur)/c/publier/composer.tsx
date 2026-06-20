'use client'

import Link from 'next/link'
import * as React from 'react'

import { toast } from '@heroui/react'

import { modifierContenu, publierContenu } from '@/app/actions/contributeur/publier'
import { useFormDraft } from '@/hooks/use-form-draft'
import { I } from '@/components/contributeur/icons'
import { CFrame, SavedBanner, type Role } from '@/components/contributeur/primitives'

import { formatDateFr, TYPE_META, type ParoisseLite, type TypeContenu } from './config'
import { DEFAULTS, FIELDS, PHOTO_CONFIG, type FieldValue, type FormValues } from './fields'
import { FieldInput } from './composer-fields'
import type { EditMeta, EditPhoto } from './edit-data'
import { PhotoField, type PhotoState } from './photo-field'
import { PreviewCard } from './preview-card'
import { SuccessScreen } from './success-screen'

interface ComposerProps {
  type: TypeContenu
  role: Role
  paroisses: ParoisseLite[]
  /** Query string à préserver en dev (`?role=…`) pour les liens internes. */
  roleQS: string
  /** Mode édition : id du document ré-ouvert depuis /c/contenu. */
  editId?: number | null
  /** Valeurs initiales du document édité (mode édition uniquement). */
  initialValues?: FormValues | null
  /** Photo déjà attachée au document édité. */
  initialPhoto?: EditPhoto | null
  /** Statut/programmation du document édité (M8). */
  initialMeta?: EditMeta | null
  /** Duplication (K9) : valeurs préremplies depuis un document existant,
   *  mais l'envoi CRÉE un nouveau document (pas d'editId). */
  duplicated?: boolean
}

type Mode = 'draft' | 'publish' | 'schedule'

interface ComposerError {
  message: string
  /** Affiche un lien « Se connecter » (session absente/expirée). */
  auth?: boolean
}

interface ComposerSuccess {
  mode: Mode
  scheduledFor?: string
}

// Crossfade léger Rédiger ↔ Aperçu (L5) — débrayé sous reduced-motion.
const COMPOSER_FADE = `
@keyframes c-fade-in { from { opacity: 0; transform: translateY(4px); } to { opacity: 1; transform: none; } }
.c-fade-view { animation: c-fade-in 200ms ease both; }
@media (prefers-reduced-motion: reduce) { .c-fade-view { animation: none; } }
`

/** Champ « titre » exigé pour enregistrer un brouillon minimal (M10). */
const DRAFT_TITLE_FIELD: Partial<Record<TypeContenu, string>> = {
  annonce: 'titre',
  evenement: 'titre',
  'vie-paroisse': 'nomPrincipal',
  groupe: 'nom',
}

/** Champs mémorisés entre deux publications du même type (M9 : la
 *  secrétaire multi-paroisses ne re-choisit pas sa paroisse 15 fois). */
const REMEMBERED_FIELDS = [
  'paroisse',
  'paroisses',
  'categorie',
  'categoriemission',
  'categorieGroupe',
] as const

export const Composer: React.FC<ComposerProps> = ({
  type,
  role,
  paroisses,
  roleQS,
  editId = null,
  initialValues = null,
  initialPhoto = null,
  initialMeta = null,
  duplicated = false,
}) => {
  const meta = TYPE_META[type]
  const isEdit = editId !== null
  // Duplication : mêmes valeurs initiales que l'édition, sans editId.
  const prefilled = isEdit || duplicated
  // Autosave local (M10) : la saisie est persistée par type en localStorage
  // (debounce 500 ms), restaurée à l'ouverture et purgée après succès.
  // Mode édition : pas d'autosave (le document DB est la source de vérité),
  // le formulaire part des valeurs du document.
  const defaults = React.useMemo<FormValues>(
    () => ({ ...DEFAULTS[type], ...(prefilled ? initialValues : null) }),
    [type, prefilled, initialValues],
  )
  const {
    draft: values,
    update,
    clear: clearDraft,
    hydrated,
  } = useFormDraft<FormValues>(`c-publier-${type}`, defaults, { disabled: prefilled })
  const [restored, setRestored] = React.useState(false)
  // Photo (annonce/événement/vie-paroisse) : hors autosave — un File ne se
  // sérialise pas en localStorage. En édition, part de la photo existante.
  const photoConf = PHOTO_CONFIG[type]
  const [photo, setPhoto] = React.useState<PhotoState>(
    initialPhoto ? { kind: 'existing', ...initialPhoto } : { kind: 'none' },
  )
  const [view, setView] = React.useState<'edit' | 'preview'>('edit')
  const [errors, setErrors] = React.useState<Record<string, string>>({})
  const [globalError, setGlobalError] = React.useState<ComposerError | null>(null)
  const [success, setSuccess] = React.useState<ComposerSuccess | null>(null)
  const [pending, startTransition] = React.useTransition()
  const scrollRef = React.useRef<HTMLDivElement>(null)

  // Programmation de publication — annonces/événements, rôles à publication
  // directe uniquement (le contributeur passe par la relecture).
  const peutProgrammer =
    (role === 'pretre' || role === 'super') && (type === 'annonce' || type === 'evenement')
  // Document déjà programmé : panneau ouvert et date préremplie — modifier
  // ne perd plus la programmation en silence (M8).
  const editScheduled = isEdit && initialMeta?.statut === 'scheduled'
  const [scheduleOpen, setScheduleOpen] = React.useState(editScheduled)
  const [scheduleDate, setScheduleDate] = React.useState(
    editScheduled ? initialMeta.datePublicationProgrammee : '',
  )
  const [scheduleError, setScheduleError] = React.useState<string | null>(null)

  const enReview = role === 'contributeur' && meta.reviewPourContributeur
  // Missions : pas de workflow brouillon. Homélies : la collection n'a pas
  // de statut (publication immédiate) — pas de brouillon non plus.
  const avecBrouillon = type !== 'mission' && type !== 'homelie'
  const visibleFields = FIELDS[type]
    .filter((f) => !f.showIf || f.showIf(values))
    // La récurrence crée une série : pas de sens en édition d'une occurrence.
    .filter((f) => !isEdit || (f.name !== 'recurrence' && f.name !== 'recurrenceFin'))

  // Signale la restauration d'une saisie précédente (une fois, post-hydratation).
  React.useEffect(() => {
    if (!hydrated || prefilled) return
    const meaningful = Object.entries(values).some(([k, v]) => {
      if (Array.isArray(v)) return v.length > 0
      if (typeof v === 'string') return v.trim() !== '' && v !== defaults[k]
      return v !== (defaults[k] ?? false)
    })
    if (meaningful) setRestored(true)
    else {
      // M9 : pas de saisie en cours → préremplit paroisse/catégorie avec les
      // derniers choix mémorisés pour ce type (sans écraser une valeur posée).
      try {
        const raw = window.localStorage.getItem(`c-publier-last-${type}`)
        if (raw) {
          const last = JSON.parse(raw) as Partial<FormValues>
          const patch: FormValues = {}
          for (const k of REMEMBERED_FIELDS) {
            const cur = values[k]
            const vide = Array.isArray(cur) ? cur.length === 0 : !cur
            if (vide && last[k] !== undefined) patch[k] = last[k]
          }
          if (Object.keys(patch).length > 0) update(patch)
        }
      } catch {
        // localStorage indisponible (navigation privée) — silencieux.
      }
    }
    // Volontaire : uniquement au passage hydrated=false→true.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hydrated])

  const onChange = (name: string, value: FieldValue) => {
    update({ [name]: value })
    setErrors((e) => {
      if (!(name in e)) return e
      const { [name]: _gone, ...rest } = e
      return rest
    })
  }

  const resetSaisie = () => {
    clearDraft()
    setPhoto({ kind: 'none' })
    setRestored(false)
    setErrors({})
    setGlobalError(null)
  }

  /**
   * Validation client par mode : un brouillon ne demande que le titre (M10),
   * la publication/programmation exige tous les champs requis.
   */
  const validate = (mode: Mode): Record<string, string> => {
    const errs: Record<string, string> = {}
    if (mode === 'draft') {
      const titleField = DRAFT_TITLE_FIELD[type]
      if (titleField) {
        const v = values[titleField]
        if (!(typeof v === 'string' && v.trim().length >= 3)) {
          errs[titleField] = 'Donnez au moins un titre (3 caractères) pour garder un brouillon.'
        }
      }
      return errs
    }
    for (const f of visibleFields) {
      if (!f.required) continue
      const v = values[f.name]
      const vide = Array.isArray(v) ? v.length === 0 : !(typeof v === 'string' && v.trim())
      if (vide) {
        errs[f.name] =
          f.kind === 'paroisse'
            ? 'Choisissez une paroisse.'
            : f.kind === 'chips'
              ? 'Choisissez une option.'
              : 'Ce champ est requis.'
      }
    }
    // Cohérence des dates : la fin ne peut pas précéder le début (audit A3 P1).
    // Le serveur le refuse déjà (publier.ts refine) ; ce contrôle donne un
    // feedback inline immédiat sans aller-retour réseau.
    const dDebut = values.dateDebut
    const dFin = values.dateFin
    if (
      typeof dDebut === 'string' &&
      dDebut &&
      typeof dFin === 'string' &&
      dFin &&
      !errs.dateFin &&
      new Date(dFin).getTime() < new Date(dDebut).getTime()
    ) {
      errs.dateFin = 'La date de fin ne peut pas précéder la date de début.'
    }
    return errs
  }

  /** Valeur min du datetime-local : maintenant + 5 min, en heure locale. */
  const minScheduleValue = () => {
    const d = new Date(Date.now() + 5 * 60 * 1000)
    const pad = (n: number) => String(n).padStart(2, '0')
    return `${String(d.getFullYear())}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`
  }

  const submit = (mode: Mode) => {
    if (mode === 'schedule') {
      // Validation client : date requise et strictement dans le futur.
      if (!scheduleDate) {
        setScheduleError('Choisissez une date et une heure de publication.')
        return
      }
      const d = new Date(scheduleDate)
      if (Number.isNaN(d.getTime()) || d.getTime() <= Date.now()) {
        setScheduleError('La date de publication doit être dans le futur.')
        return
      }
      setScheduleError(null)
    }
    const errs = validate(mode)
    if (Object.keys(errs).length > 0) {
      setErrors(errs)
      setView('edit')
      setGlobalError({ message: 'Quelques champs demandent encore votre attention.' })
      scrollRef.current?.scrollTo({ top: 0, behavior: 'smooth' })
      return
    }
    setGlobalError(null)
    const fd = new FormData()
    fd.set('mode', mode)
    if (mode === 'schedule') fd.set('datePublicationProgrammee', scheduleDate)
    for (const f of visibleFields) {
      const v = values[f.name]
      if (Array.isArray(v)) {
        v.forEach((item) => {
          fd.append(f.name, item)
        })
      } else if (typeof v === 'boolean') fd.set(f.name, v ? 'true' : 'false')
      else if (typeof v === 'string' && v.trim()) fd.set(f.name, v)
    }
    // Photo : fichier compressé client + intention (keep/replace/remove).
    if (photoConf) {
      if (photo.kind === 'new') {
        fd.set('photoAction', 'replace')
        fd.set('photoFile', photo.file)
      } else if (photo.kind === 'existing') {
        fd.set('photoAction', 'keep')
      } else if (isEdit && initialPhoto) {
        fd.set('photoAction', 'remove')
      }
      // Accord famille (vie-paroisse) : envoyé avec la photo.
      if (type === 'vie-paroisse') {
        fd.set('consentementPhoto', values.consentementPhoto === true ? 'true' : 'false')
      }
    }
    startTransition(async () => {
      // C2 : aucun échec (action, réseau, session) ne doit faire tomber le
      // composer sur l'error boundary — tout s'affiche inline, saisie intacte.
      try {
        const res = isEdit
          ? await modifierContenu(type, editId, fd)
          : await publierContenu(type, fd)
        if (res.ok) {
          // M9 : mémorise paroisse/catégorie pour la prochaine publication.
          try {
            const last: FormValues = {}
            for (const k of REMEMBERED_FIELDS) {
              if (values[k] !== undefined) last[k] = values[k]
            }
            window.localStorage.setItem(`c-publier-last-${type}`, JSON.stringify(last))
          } catch {
            // Silencieux — le confort de pré-remplissage n'est pas critique.
          }
          setSuccess({ mode, scheduledFor: mode === 'schedule' ? scheduleDate : undefined })
          setScheduleOpen(false)
          clearDraft()
          setPhoto({ kind: 'none' })
          setRestored(false)
        } else {
          // Erreur d'auth : bannière inline conservée (lien « Se connecter »).
          // Autres erreurs : toast non bloquant (M21), saisie intacte.
          if (res.code === 'auth') {
            setGlobalError({ message: res.error, auth: true })
          } else {
            toast.danger(res.error)
          }
        }
      } catch {
        toast.danger(
          'La connexion a été interrompue — rien n’a été perdu. Vérifiez votre réseau puis réessayez.',
        )
      }
    })
  }

  const segBtn = (active: boolean): React.CSSProperties => ({
    height: 30,
    padding: '0 13px',
    borderRadius: 9999,
    border: 'none',
    fontFamily: 'inherit',
    fontSize: 11.5,
    fontWeight: 600,
    cursor: 'pointer',
    background: active ? 'var(--c-primary)' : 'transparent',
    color: active ? '#fff' : 'var(--c-text-muted)',
    transition: 'background 150ms ease, color 150ms ease',
  })

  return (
    <CFrame>
      <div className="c-topbar" style={{ gap: 10 }}>
        <Link
          href={`/c/publier${roleQS}`}
          aria-label="Revenir au choix du type"
          style={{
            width: 36,
            height: 36,
            borderRadius: 12,
            border: '1px solid var(--c-border)',
            background: 'var(--c-surface)',
            display: 'grid',
            placeItems: 'center',
            color: 'var(--c-text)',
            textDecoration: 'none',
            flexShrink: 0,
          }}
        >
          <I.chevronLeft size={18} />
        </Link>
        <h1
          style={{
            flex: 1,
            minWidth: 0,
            margin: 0,
            fontFamily: 'var(--ff-display)',
            fontSize: 17,
            fontWeight: 600,
            letterSpacing: '-0.02em',
            whiteSpace: 'nowrap',
            overflow: 'hidden',
            textOverflow: 'ellipsis',
          }}
        >
          {isEdit ? meta.editTitle : meta.composerTitle}
        </h1>
        {!success ? (
          <div
            style={{
              display: 'flex',
              gap: 2,
              padding: 3,
              borderRadius: 9999,
              background: 'var(--c-bg-2)',
              flexShrink: 0,
            }}
            role="group"
            aria-label="Basculer entre rédaction et aperçu"
          >
            <button
              type="button"
              style={segBtn(view === 'edit')}
              aria-pressed={view === 'edit'}
              onClick={() => {
                setView('edit')
              }}
            >
              Rédiger
            </button>
            <button
              type="button"
              style={segBtn(view === 'preview')}
              aria-pressed={view === 'preview'}
              onClick={() => {
                setView('preview')
              }}
            >
              Aperçu
            </button>
          </div>
        ) : null}
      </div>

      {success ? (
        <SuccessScreen
          type={type}
          mode={success.mode}
          enReview={enReview}
          scheduledFor={success.scheduledFor}
          roleQS={roleQS}
          edited={isEdit}
        />
      ) : (
        <>
          <style>{COMPOSER_FADE}</style>
          <div className="c-scroll" ref={scrollRef}>
            {view === 'edit' ? (
              <div key="edit" className="c-fade-view" style={{ padding: '14px 16px 4px' }}>
                {duplicated ? (
                  <div style={{ marginBottom: 12 }}>
                    <SavedBanner text="Copie préremplie — pensez à ajuster la date avant de publier" />
                  </div>
                ) : null}
                {editScheduled ? (
                  <div
                    className="surface-cream"
                    style={{
                      marginBottom: 12,
                      padding: '10px 13px',
                      display: 'flex',
                      gap: 9,
                      alignItems: 'center',
                      fontSize: 12.5,
                      color: 'var(--c-text-muted)',
                    }}
                  >
                    <I.clock size={14} style={{ flexShrink: 0 }} />
                    <span>
                      Contenu programmé
                      {initialMeta.datePublicationProgrammee
                        ? ` pour le ${formatDateFr(initialMeta.datePublicationProgrammee, true)}`
                        : ''}
                      . « Publier » le met en ligne immédiatement ; « Programmer » garde ou change
                      la date.
                    </span>
                  </div>
                ) : null}
                {restored ? (
                  <div style={{ marginBottom: 12 }}>
                    <SavedBanner
                      text="Saisie précédente restaurée"
                      action={
                        <button
                          type="button"
                          onClick={resetSaisie}
                          style={{
                            border: 'none',
                            background: 'none',
                            padding: 0,
                            font: 'inherit',
                            color: 'inherit',
                            textDecoration: 'underline',
                            cursor: 'pointer',
                          }}
                        >
                          Repartir de zéro
                        </button>
                      }
                    />
                  </div>
                ) : null}
                {visibleFields.map((f) => (
                  <FieldInput
                    key={f.name}
                    def={f}
                    values={values}
                    paroisses={paroisses}
                    error={errors[f.name]}
                    onChange={onChange}
                  />
                ))}
                {photoConf ? (
                  <PhotoField label={photoConf.label} photo={photo} onChange={setPhoto} />
                ) : null}
                {type === 'vie-paroisse' && photo.kind !== 'none' ? (
                  <FieldInput
                    def={{
                      kind: 'toggle',
                      name: 'consentementPhoto',
                      label: 'Accord de la famille pour afficher la photo',
                      description:
                        'Sans cet accord (RGPD), la photo ne sera jamais visible publiquement.',
                    }}
                    values={values}
                    paroisses={paroisses}
                    error={errors.consentementPhoto}
                    onChange={onChange}
                  />
                ) : null}
                {enReview ? (
                  <div
                    className="surface-cream"
                    style={{ padding: 12, display: 'flex', gap: 10, alignItems: 'flex-start' }}
                  >
                    <I.eye size={15} color="var(--c-text-muted)" style={{ marginTop: 1 }} />
                    <p
                      style={{
                        margin: 0,
                        fontSize: 12,
                        lineHeight: 1.5,
                        color: 'var(--c-text-muted)',
                      }}
                    >
                      Merci pour votre contribution. Un prêtre ou un modérateur relira votre contenu
                      avant sa publication.
                    </p>
                  </div>
                ) : null}
              </div>
            ) : (
              <div key="preview" className="c-fade-view">
                <PreviewCard
                  type={type}
                  values={values}
                  paroisses={paroisses}
                  photoUrl={
                    photo.kind === 'new'
                      ? photo.previewUrl
                      : photo.kind === 'existing'
                        ? photo.url
                        : null
                  }
                  photoMasquee={
                    type === 'vie-paroisse'
                      ? photo.kind !== 'none' && values.consentementPhoto !== true
                      : false
                  }
                />
              </div>
            )}
          </div>

          {scheduleOpen ? (
            <div
              className="surface"
              role="group"
              aria-label="Programmer la publication"
              style={{
                position: 'absolute',
                left: 14,
                right: 14,
                bottom: 92,
                zIndex: 24,
                padding: 14,
                display: 'flex',
                flexDirection: 'column',
                gap: 10,
                boxShadow: 'var(--sh-2)',
              }}
            >
              <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                <I.clock size={15} color="var(--c-text-muted)" />
                <p style={{ margin: 0, fontSize: 13, fontWeight: 600 }}>
                  Programmer la publication
                </p>
              </div>
              <label
                htmlFor="composer-schedule-date"
                style={{ fontSize: 11.5, color: 'var(--c-text-muted)' }}
              >
                Date et heure de parution (la publication sera automatique)
              </label>
              <input
                id="composer-schedule-date"
                className="input"
                type="datetime-local"
                min={minScheduleValue()}
                value={scheduleDate}
                aria-label="Date et heure de publication programmée"
                aria-invalid={scheduleError ? true : undefined}
                onChange={(e) => {
                  setScheduleDate(e.target.value)
                  setScheduleError(null)
                }}
                style={{ WebkitAppearance: 'none', appearance: 'none' }}
              />
              {scheduleError ? (
                <p role="alert" style={{ margin: 0, fontSize: 12, color: 'var(--c-warning)' }}>
                  {scheduleError}
                </p>
              ) : null}
              <div style={{ display: 'flex', gap: 8 }}>
                <button
                  type="button"
                  className="btn btn-secondary"
                  style={{ padding: '0 14px' }}
                  disabled={pending}
                  onClick={() => {
                    setScheduleOpen(false)
                    setScheduleError(null)
                  }}
                >
                  Annuler
                </button>
                <button
                  type="button"
                  className="btn btn-primary"
                  style={{ flex: 1 }}
                  disabled={pending}
                  onClick={() => {
                    submit('schedule')
                  }}
                >
                  {pending ? 'Envoi en cours…' : 'Programmer'}
                </button>
              </div>
            </div>
          ) : null}

          {globalError ? (
            <div
              role="alert"
              style={{
                position: 'absolute',
                left: 14,
                right: 14,
                bottom: scheduleOpen ? 310 : 92,
                zIndex: 23,
                display: 'flex',
                gap: 9,
                alignItems: 'flex-start',
                padding: '11px 13px',
                borderRadius: 12,
                background: 'var(--c-warning-bg)',
                border: '1px solid rgba(153, 27, 27, 0.18)',
                color: 'var(--c-warning)',
                fontSize: 12.5,
                lineHeight: 1.45,
                boxShadow: 'var(--sh-2)',
              }}
            >
              <I.warning size={15} style={{ marginTop: 1 }} />
              <span style={{ flex: 1 }}>
                {globalError.message}
                {globalError.auth ? (
                  <>
                    {' '}
                    <Link
                      href="/c/connexion"
                      style={{ color: 'inherit', fontWeight: 700, textDecoration: 'underline' }}
                    >
                      Se connecter
                    </Link>
                  </>
                ) : null}
              </span>
            </div>
          ) : null}

          <div className="c-sticky-bar">
            {avecBrouillon ? (
              <button
                type="button"
                className="btn btn-secondary"
                style={{ padding: '0 14px' }}
                disabled={pending}
                aria-label="Enregistrer le brouillon"
                onClick={() => {
                  submit('draft')
                }}
              >
                {peutProgrammer ? 'Brouillon' : 'Enregistrer le brouillon'}
              </button>
            ) : null}
            {peutProgrammer ? (
              <button
                type="button"
                className="btn btn-secondary"
                style={{ padding: '0 12px', gap: 6 }}
                disabled={pending}
                aria-expanded={scheduleOpen}
                aria-label="Programmer la publication à une date choisie"
                onClick={() => {
                  setScheduleOpen((o) => !o)
                  setScheduleError(null)
                }}
              >
                <I.clock size={15} />
                Programmer
              </button>
            ) : null}
            <button
              type="button"
              className="btn btn-primary"
              style={{ flex: 1 }}
              disabled={pending}
              onClick={() => {
                submit('publish')
              }}
            >
              {pending ? 'Envoi en cours…' : enReview ? 'Soumettre' : 'Publier'}
            </button>
          </div>
        </>
      )}
    </CFrame>
  )
}
