import type { statusLabels } from './i18n'

export type Status = keyof (typeof statusLabels)['en']
export type Page = 'dashboard' | 'companies' | 'operations' | 'company-detail' | 'operation-detail'
export type CompanyTab = 'general' | 'legal' | 'sales' | 'storage' | 'delegates' | 'decision'
export type OperationTab = 'overview' | 'products' | 'history'

export type CompanyRecord = {
  id: string
  uuid: string
  name: string
  rne: string
  submitted: string
  status: Status
  email: string
}

export type OperationRecord = {
  id: string
  submitted: string
  importer: string
  supplier: string
  products: string
  status: Status
  institution: string
  opinion: Status
  assigned: boolean
}
