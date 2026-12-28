// auth.enums.ts : doit rester aligné avec les enums Java RoleType et Institution du back-end
import type { Libelle } from './dossier.enums'

export const RoleType = {
  IMPORTATEUR: 'IMPORTATEUR',
  DELEGUE: 'DELEGUE',
  AGENT: 'AGENT',
  VALIDATEUR: 'VALIDATEUR',
  ADMIN: 'ADMIN',
  SUPER_ADMIN: 'SUPER_ADMIN',
} as const
export type RoleType = (typeof RoleType)[keyof typeof RoleType]

export const LIBELLES_ROLE: Record<RoleType, Libelle> = {
  [RoleType.IMPORTATEUR]: { fr: 'Importateur', ar: 'مورّد', en: 'Importer' },
  [RoleType.DELEGUE]: { fr: 'Délégué', ar: 'مفوَّض', en: 'Delegate' },
  [RoleType.AGENT]: { fr: 'Agent', ar: 'عون', en: 'Agent' },
  [RoleType.VALIDATEUR]: { fr: 'Validateur', ar: 'مُصادِق', en: 'Validator' },
  [RoleType.ADMIN]: { fr: 'Administrateur', ar: 'مشرف', en: 'Administrator' },
  [RoleType.SUPER_ADMIN]: { fr: 'Super administrateur', ar: 'مشرف عام', en: 'Super administrator' },
}

/** Roles allowed to sign in to the back-office; every other role is refused after login and after each refresh. */
export const ROLES_BACKOFFICE_AUTORISES: readonly RoleType[] = [RoleType.AGENT, RoleType.VALIDATEUR]

export const estRoleBackoffice = (role: string | null | undefined): role is RoleType =>
  !!role && (ROLES_BACKOFFICE_AUTORISES as readonly string[]).includes(role)

export const Institution = {
  INSSPA: 'INSSPA',
  COMMERCE: 'COMMERCE',
  INDUSTRY: 'INDUSTRY',
} as const
export type Institution = (typeof Institution)[keyof typeof Institution]

export const LIBELLES_INSTITUTION: Record<Institution, Libelle> = {
  [Institution.INSSPA]: { fr: 'INSSPA', ar: 'الهيئة الوطنية للسلامة الصحية للمنتجات الغذائية', en: 'INSSPA' },
  [Institution.COMMERCE]: { fr: 'Ministère du Commerce', ar: 'وزارة التجارة', en: 'Ministry of Trade' },
  [Institution.INDUSTRY]: { fr: "Ministère de l'Industrie", ar: 'وزارة الصناعة', en: 'Ministry of Industry' },
}

/** Short labels for tight places (header); institutions not listed here use LIBELLES_INSTITUTION. */
export const LIBELLES_INSTITUTION_COURTS: Partial<Record<Institution, Libelle>> = {
  [Institution.INSSPA]: { fr: 'INSSPA', ar: 'INSSPA', en: 'INSSPA' },
}
