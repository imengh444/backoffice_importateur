import type { statusLabels } from './i18n'

export type Status = keyof (typeof statusLabels)['en']
export type Page = 'dashboard' | 'companies' | 'operations' | 'company-detail'
export type CompanyTab = 'general' | 'legal' | 'sales' | 'storage' | 'delegates' | 'decision'

export type DocumentView = {
  name: string
  url: string | null
  sizeBytes: number | null
}

export type LocationView = {
  governorate: string | null
  address: string | null
  postalCode: string | null
  manager: string | null
  phone: string | null
}

export type StorageView = LocationView & {
  rented: boolean | null
  leaseContract: DocumentView | null
}

export type DelegateView = {
  name: string | null
  email: string | null
  phone: string | null
  role: string | null
  status: string | null
}

export type GeneralInfoView = {
  rne: string | null
  legalName: string | null
  legalForm: string | null
  rneStatus: string | null
  rneVerified: boolean | null
  headOffice: string | null
  email: string | null
  phone: string | null
  website: string | null
}

export type LegalInfoView = {
  foreignParticipation: boolean | null
  foreignShare: number | null
  manager: { name: string | null; nationality: string | null; role: string | null } | null
  productTypes: string[]
  articles: DocumentView | null
  traderCard: DocumentView | null
  centralBankCertificate: DocumentView | null
}

export type DossierStepView<Data> = {
  /** False when the response does not contain this step. */
  present: boolean
  status: Status | null
  motif: string | null
  data: Data
}

export type DossierSteps = {
  general: DossierStepView<GeneralInfoView>
  legal: DossierStepView<LegalInfoView>
  sales: DossierStepView<LocationView[]>
  storage: DossierStepView<StorageView[]>
  delegates: DossierStepView<DelegateView[]>
}

export type DossierView = {
  uuid: string
  status: Status | null
  submittedAt: string | null
  companyName: string | null
  rne: string | null
  steps: DossierSteps
}
