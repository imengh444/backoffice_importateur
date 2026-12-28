// auth.enums.ts : doit rester aligné avec l'enum Java RoleType du back-end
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

/** Roles allowed to sign in to the back-office. IMPORTATEUR and DELEGUE (front-office users) are refused. */
export const ROLES_BACKOFFICE_AUTORISES: readonly RoleType[] = [
  RoleType.AGENT,
  RoleType.VALIDATEUR,
  RoleType.ADMIN,
  RoleType.SUPER_ADMIN,
]

export const estRoleBackoffice = (role: string | null | undefined): role is RoleType =>
  !!role && (ROLES_BACKOFFICE_AUTORISES as readonly string[]).includes(role)
