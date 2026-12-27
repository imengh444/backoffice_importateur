import { LIBELLES_ETAPE_DOSSIER, estConnu, libelle } from './api/dossier.enums'
import type { Language, MessageKey } from './i18n'
import type { DossierTab } from './types'

/** Short description of each step (the step names themselves come from LIBELLES_ETAPE_DOSSIER). */
export const dossierTabDescriptions: Record<DossierTab, MessageKey> = {
  general: 'stepGeneralDesc',
  legal: 'stepLegalDesc',
  sales: 'stepSalesDesc',
  storage: 'stepStorageDesc',
  delegates: 'stepDelegatesDesc',
}

/** Name of an EtapeDossier: localised when the code is known, otherwise the API `libelle`, otherwise the raw code. */
export const stepName = (code: string, language: Language, apiLabel?: string | null) =>
  estConnu(LIBELLES_ETAPE_DOSSIER, code) ? libelle(LIBELLES_ETAPE_DOSSIER, code, language) : apiLabel ?? code
