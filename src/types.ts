import type { CodeApi, EtapeDossier, StatusAccount, StatutDossier, StatutEtape } from './api/dossier.enums'

export type Page = 'dashboard' | 'companies' | 'operations' | 'company-detail'
export type CompanyTab = 'general' | 'legal' | 'sales' | 'storage' | 'delegates' | 'decision'

export type DocumentView = {
  /** Identifies the document for the download API (not specified yet). */
  code: string | null
  name: string | null
  contentType: string | null
  sizeBytes: number | null
}

export type GeneralInfoView = {
  companyUuid: string | null
  legalName: string | null
  tradeName: string | null
  taxId: string | null
  registryNumber: string | null
  rne: {
    syncedAt: string | null
    legalForm: string | null
    rneStatus: string | null
    director: string | null
    headOfficeFr: string | null
    headOfficeAr: string | null
  }
  cnss: {
    syncedAt: string | null
    affiliationNumber: string | null
    affiliationStatus: string | null
    declaredHeadcount: number | null
  }
  contact: {
    email: string | null
    phone: string | null
    website: string | null
    address: string | null
    city: string | null
    postalCode: string | null
  }
}

export type LegalInfoView = {
  articles: DocumentView | null
  /** Free text from the backend (String), e.g. "OUI" / "NON". */
  foreignParticipation: string | null
  foreignParticipationOver50: string | null
  managerNationality: string | null
  centralBankAuthorization: DocumentView | null
  traderCard: DocumentView | null
  productTypes: string[]
  departments: string[]
}

export type LocationView = {
  uuid: string | null
  governorate: string | null
  delegation: string | null
  locality: string | null
  address: string | null
  postalCode: string | null
  managerName: string | null
  managerCin: string | null
  managerPhone: string | null
}

export type StorageView = LocationView & {
  depotType: string | null
  rented: boolean
  leaseContract: DocumentView | null
}

export type LegalRepresentativeView = {
  uuid: string | null
  latinName: string | null
  arabicName: string | null
  role: string | null
  email: string | null
  phone: string | null
  account: CodeApi<StatusAccount> | null
  identityCertified: boolean
  nationality: string | null
  passportNumber: string | null
  passport: DocumentView | null
}

export type DelegateView = {
  uuid: string | null
  latinName: string | null
  arabicName: string | null
  email: string | null
  post: string | null
  account: CodeApi<StatusAccount> | null
  startDate: string | null
  endDate: string | null
}

export type DossierTab = Exclude<CompanyTab, 'decision'>

/** One entry of `etapes[]`, sorted by `ordre`. */
export type DossierStepView = {
  /** Real EtapeDossier code, sent back as `etape` in correction requests. */
  code: CodeApi<EtapeDossier>
  order: number | null
  label: string | null
  status: CodeApi<StatutEtape> | null
  /** Reason of the latest correction request. */
  comment: string | null
  decidedAt: string | null
  /** Tab showing this step's data; null for an EtapeDossier code unknown to the UI. */
  tab: DossierTab | null
}

export type DossierView = {
  uuid: string
  status: CodeApi<StatutDossier> | null
  submissionNumber: number | null
  submittedAt: string | null
  companyName: string | null
  taxId: string | null
  steps: DossierStepView[]
  general: GeneralInfoView
  legal: LegalInfoView
  salesPoints: LocationView[]
  storagePoints: StorageView[]
  legalRepresentatives: LegalRepresentativeView[]
  delegates: DelegateView[]
}

/** One row of the dossier list (GET /api/agent/dossiers). */
export type DossierSummaryView = {
  /** null when the dossier has never been opened: the row cannot open /dossiers/{uuid}. */
  uuid: string | null
  companyUuid: string | null
  companyName: string | null
  taxId: string | null
  status: CodeApi<StatutDossier> | null
  submissionNumber: number | null
  submittedAt: string | null
}

export type PageView<T> = {
  items: T[]
  /** 0-based. */
  page: number
  size: number
  totalElements: number
  totalPages: number
}
