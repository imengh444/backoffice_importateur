// Labels come from dossier.enums.ts (libelle); this only adds the colour tone of each known code.
import {
  LIBELLES_STATUS_ACCOUNT,
  LIBELLES_STATUT_DOSSIER,
  LIBELLES_STATUT_ETAPE,
  estConnu,
  libelle,
  type StatusAccount,
  type StatutDossier,
  type StatutEtape,
} from './api/dossier.enums'
import type { Language } from './i18n'

export type StatusKind = 'dossier' | 'step' | 'account'
export type StatusTone = 'draft' | 'toReview' | 'inProgress' | 'changes' | 'verified' | 'rejected' | 'active'

const tables = {
  dossier: LIBELLES_STATUT_DOSSIER,
  step: LIBELLES_STATUT_ETAPE,
  account: LIBELLES_STATUS_ACCOUNT,
}

const tones: Record<StatusKind, Record<string, StatusTone>> = {
  dossier: {
    BROUILLON: 'draft',
    SOUMIS: 'toReview',
    EN_COURS_VALIDATION: 'inProgress',
    A_CORRIGER: 'changes',
    VALIDE: 'verified',
    REJETE: 'rejected',
  } satisfies Record<StatutDossier, StatusTone>,
  step: {
    NON_SOUMISE: 'draft',
    EN_ATTENTE: 'toReview',
    VALIDEE: 'verified',
    A_CORRIGER: 'changes',
  } satisfies Record<StatutEtape, StatusTone>,
  account: {
    ACTIVE: 'active',
  } satisfies Record<StatusAccount, StatusTone>,
}

export const isKnownStatus = (kind: StatusKind, code: string | null | undefined) => estConnu<string>(tables[kind], code)

/** Localised label; the raw code when unknown; '' when there is no code. */
export const statusLabel = (kind: StatusKind, code: string | null | undefined, language: Language) => libelle<string>(tables[kind], code, language)

export const statusTone = (kind: StatusKind, code: string | null | undefined): StatusTone | null =>
  code && Object.hasOwn(tones[kind], code) ? tones[kind][code] : null
