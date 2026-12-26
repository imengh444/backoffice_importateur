import type { Language } from '../i18n'
import type { CompanyRecord, OperationRecord } from '../types'

// Placeholder dossier UUIDs: replace with the backend's identifiers once dossiers are loaded from the API.
export const initialCompanies: CompanyRecord[] = [
  { id: 'sti', uuid: '3f2b8c1e-6a4d-4f0b-9c21-7e5d8a1b2c01', name: "STÉ TUNISIENNE D'IMPORT", rne: '1234567A', submitted: '30/09/2026', status: 'toReview', email: 'contact@societe.tn' },
  { id: 'agro', uuid: '3f2b8c1e-6a4d-4f0b-9c21-7e5d8a1b2c02', name: 'AGRO DISTRIBUTION SUARL', rne: '7777777E', submitted: '29/09/2026', status: 'toReview', email: 'contact@agro.tn' },
  { id: 'def', uuid: '3f2b8c1e-6a4d-4f0b-9c21-7e5d8a1b2c03', name: 'STE DEF', rne: '3333333B', submitted: '27/09/2026', status: 'inProgress', email: 'bureau@def.tn' },
  { id: 'ghi', uuid: '3f2b8c1e-6a4d-4f0b-9c21-7e5d8a1b2c04', name: 'STE GHI', rne: '4444444D', submitted: '25/09/2026', status: 'changes', email: 'contact@ghi.tn' },
  { id: 'medimport', uuid: '3f2b8c1e-6a4d-4f0b-9c21-7e5d8a1b2c05', name: 'MEDIMPORT SARL', rne: '5555555C', submitted: '12/09/2026', status: 'verified', email: 'info@medimport.tn' },
  { id: 'abc', uuid: '3f2b8c1e-6a4d-4f0b-9c21-7e5d8a1b2c06', name: 'STE ABC', rne: '2222222A', submitted: '05/09/2026', status: 'rejected', email: 'admin@abc.tn' },
]

export const initialOperations: OperationRecord[] = [
  { id: 'OP-2026-093', submitted: '30/09/2026', importer: "STÉ TUNISIENNE D'IMPORT", supplier: 'EURO SUPPLIES SPA', products: '1 / 3', status: 'toReview', institution: 'Commerce', opinion: 'waiting', assigned: false },
  { id: 'OP-2026-092', submitted: '28/09/2026', importer: "STÉ TUNISIENNE D'IMPORT", supplier: 'EURO SUPPLIES SPA', products: '2 / 2', status: 'inProgress', institution: 'Commerce', opinion: 'inProgress', assigned: true },
  { id: 'OP-2026-089', submitted: '24/09/2026', importer: 'MEDIMPORT SARL', supplier: 'TECH GLOBAL LTD', products: '1 / 2', status: 'verified', institution: 'Commerce', opinion: 'valid', assigned: true },
  { id: 'OP-2026-087', submitted: '19/09/2026', importer: 'STE ABC', supplier: 'ITALIA MACCHINE SRL', products: '1 / 1', status: 'changes', institution: 'Commerce', opinion: 'changes', assigned: true },
  { id: 'OP-2026-081', submitted: '02/09/2026', importer: 'MEDIMPORT SARL', supplier: 'NORD IMPORT SARL', products: '1 / 2', status: 'rejected', institution: 'Commerce', opinion: 'invalid', assigned: true },
  { id: 'OP-2026-078', submitted: '29/08/2026', importer: 'STE GHI', supplier: 'ASIA TRADING CO.', products: '2 / 3', status: 'inProgress', institution: 'Commerce', opinion: 'inProgress', assigned: true },
]

export const institutionNames: Record<Language, string[]> = {
  en: ['Ministry of Trade', 'Ministry of Industry', 'INSSPA'],
  fr: ['Ministère du Commerce', 'Ministère de l’Industrie', 'INSSPA'],
  ar: ['وزارة التجارة', 'وزارة الصناعة', 'الهيئة الوطنية للسلامة الصحية'],
}

export const weekBars = [
  { label: 'W1', received: 42, reviewed: 31 },
  { label: 'W2', received: 55, reviewed: 38 },
  { label: 'W3', received: 47, reviewed: 40 },
  { label: 'W4', received: 68, reviewed: 49 },
  { label: 'W5', received: 54, reviewed: 44 },
  { label: 'W6', received: 79, reviewed: 62 },
  { label: 'W7', received: 69, reviewed: 58 },
  { label: 'W8', received: 86, reviewed: 71 },
]
