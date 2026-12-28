// dossier.enums.ts : doit rester aligné avec les enums Java du back-end
// `erasableSyntaxOnly` forbids TypeScript `enum`: each enum is a const object plus a type of the same name.

export const StatutDossier = {
  BROUILLON: 'BROUILLON',
  SOUMIS: 'SOUMIS',
  EN_COURS_VALIDATION: 'EN_COURS_VALIDATION', // conservé pour les anciens dossiers
  A_CORRIGER: 'A_CORRIGER',
  VALIDE: 'VALIDE',
  REJETE: 'REJETE',
} as const
export type StatutDossier = (typeof StatutDossier)[keyof typeof StatutDossier]

export const StatutEtape = {
  NON_SOUMISE: 'NON_SOUMISE',
  EN_ATTENTE: 'EN_ATTENTE',
  VALIDEE: 'VALIDEE',
  A_CORRIGER: 'A_CORRIGER',
} as const
export type StatutEtape = (typeof StatutEtape)[keyof typeof StatutEtape]

export const EtapeDossier = {
  INFOS_GENERALES: 'INFOS_GENERALES',
  INFOS_JURIDIQUES: 'INFOS_JURIDIQUES',
  POINTS_VENTE: 'POINTS_VENTE',
  DEPOTS_STOCKAGE: 'DEPOTS_STOCKAGE',
  DELEGUES: 'DELEGUES',
} as const
export type EtapeDossier = (typeof EtapeDossier)[keyof typeof EtapeDossier]

export const StatusAccount = {
  ACTIVE: 'ACTIVE',
  // à compléter avec les autres valeurs de l'enum Java StatusAccount
} as const
export type StatusAccount = (typeof StatusAccount)[keyof typeof StatusAccount]

/** A code received from the API: one of the known enum values, or any other string (displayed raw). */
export type CodeApi<T extends string> = T | (string & {})

export type Langue = 'fr' | 'ar' | 'en'

export type Libelle = Record<Langue, string>

export const LIBELLES_STATUT_DOSSIER: Record<StatutDossier, Libelle> = {
  [StatutDossier.BROUILLON]: { fr: 'Brouillon', ar: 'مسودة', en: 'Draft' },
  [StatutDossier.SOUMIS]: { fr: 'À traiter', ar: 'في انتظار المعالجة', en: 'To process' },
  [StatutDossier.EN_COURS_VALIDATION]: { fr: 'En cours de validation', ar: 'قيد الدراسة', en: 'Under validation' },
  [StatutDossier.A_CORRIGER]: { fr: 'À corriger', ar: 'يتطلب تصحيح', en: 'To correct' },
  [StatutDossier.VALIDE]: { fr: 'Vérifié', ar: 'تم التحقق', en: 'Verified' },
  [StatutDossier.REJETE]: { fr: 'Rejeté', ar: 'مرفوض', en: 'Rejected' },
}

export const LIBELLES_STATUT_ETAPE: Record<StatutEtape, Libelle> = {
  [StatutEtape.NON_SOUMISE]: { fr: 'Non soumise', ar: 'غير مقدمة', en: 'Not submitted' },
  [StatutEtape.EN_ATTENTE]: { fr: 'À traiter', ar: 'في انتظار المعالجة', en: 'To process' },
  [StatutEtape.VALIDEE]: { fr: 'Vérifiée', ar: 'تم التحقق', en: 'Verified' },
  [StatutEtape.A_CORRIGER]: { fr: 'À corriger', ar: 'يتطلب تصحيح', en: 'To correct' },
}

export const LIBELLES_ETAPE_DOSSIER: Record<EtapeDossier, Libelle> = {
  [EtapeDossier.INFOS_GENERALES]: { fr: 'Informations générales', ar: 'المعطيات العامة', en: 'General information' },
  [EtapeDossier.INFOS_JURIDIQUES]: { fr: 'Dossier juridique', ar: 'الملف القانوني', en: 'Legal file' },
  [EtapeDossier.POINTS_VENTE]: { fr: 'Points de vente', ar: 'نقاط البيع', en: 'Points of sale' },
  [EtapeDossier.DEPOTS_STOCKAGE]: { fr: 'Points de stockage', ar: 'نقاط الخزن', en: 'Storage points' },
  [EtapeDossier.DELEGUES]: { fr: 'Utilisateurs délégués', ar: 'المستخدمون المفوضون', en: 'Delegated users' },
}

export const LIBELLES_STATUS_ACCOUNT: Record<StatusAccount, Libelle> = {
  [StatusAccount.ACTIVE]: { fr: 'Actif', ar: 'نشط', en: 'Active' },
}

/** Libellé d'un code reçu de l'API ; renvoie le code brut s'il est inconnu. */
export function libelle<T extends string>(
  table: Record<T, Libelle>, code: string | null | undefined, langue: Langue,
): string {
  if (!code) return ''
  return (Object.hasOwn(table, code) ? table[code as T][langue] : undefined) ?? code
}

/** True when `code` is a value of the given enum table. */
export const estConnu = <T extends string>(table: Record<T, Libelle>, code: string | null | undefined): code is T =>
  !!code && Object.hasOwn(table, code)
