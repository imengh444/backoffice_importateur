// Single place where the GET /api/agent/{uuid}/dossier response is turned into the UI model.
// The response contract is assumed (see dossierDto.ts): adjust this file when the real one is known.
import type { DossierStepCode } from './agentDossiers'
import type {
  DepotStockageDto,
  DelegueDto,
  DocumentDto,
  DossierDto,
  EtapeDto,
  InfosGeneralesDto,
  InfosJuridiquesDto,
  LieuDto,
} from './dossierDto'
import type {
  DelegateView,
  DocumentView,
  DossierStepView,
  DossierView,
  GeneralInfoView,
  LegalInfoView,
  LocationView,
  Status,
  StorageView,
} from '../types'

const dossierStatuses: Record<string, Status> = {
  SOUMIS: 'toReview',
  EN_COURS: 'inProgress',
  A_CORRIGER: 'changes',
  VALIDE: 'verified',
  REJETE: 'rejected',
}

const stepStatuses: Record<string, Status> = {
  EN_ATTENTE: 'waiting',
  A_CORRIGER: 'changes',
  VALIDEE: 'verified',
  REJETEE: 'rejected',
}

// The payload comes from the network: never trust the declared types blindly.
const text = (value: unknown): string | null => {
  if (typeof value === 'number' && Number.isFinite(value)) return String(value)
  if (typeof value !== 'string') return null
  const trimmed = value.trim()
  return trimmed ? trimmed : null
}
const flag = (value: unknown): boolean | null => (typeof value === 'boolean' ? value : null)
const number = (value: unknown): number | null => (typeof value === 'number' && Number.isFinite(value) ? value : null)
const record = <T extends object>(value: unknown): Partial<T> => (value && typeof value === 'object' && !Array.isArray(value) ? (value as Partial<T>) : {})
const list = <T extends object>(value: unknown): Partial<T>[] => (Array.isArray(value) ? value.map((item) => record<T>(item)) : [])
const joinNames = (...parts: unknown[]) => text(parts.map(text).filter(Boolean).join(' '))
const statusOf = (value: unknown, table: Record<string, Status>) => {
  const code = text(value)?.toUpperCase()
  return code ? table[code] ?? null : null
}

const mapDocument = (value: unknown): DocumentView | null => {
  const dto = record<DocumentDto>(value)
  const name = text(dto.nom)
  const url = text(dto.url)
  if (!name && !url) return null
  return { name: name ?? url ?? '', url, sizeBytes: number(dto.taille) }
}

const mapLocation = (dto: Partial<LieuDto>): LocationView => ({
  governorate: text(dto.gouvernorat),
  address: text(dto.adresse),
  postalCode: text(dto.codePostal),
  manager: text(dto.responsable),
  phone: text(dto.telephone),
})

const mapGeneral = (value: unknown): GeneralInfoView => {
  const dto = record<InfosGeneralesDto>(value)
  return {
    rne: text(dto.rne),
    legalName: text(dto.raisonSociale),
    legalForm: text(dto.formeJuridique),
    rneStatus: text(dto.statutRne),
    rneVerified: flag(dto.verifieRne),
    headOffice: text(dto.adresseSiege),
    email: text(dto.email),
    phone: text(dto.telephone),
    website: text(dto.siteWeb),
  }
}

const mapLegal = (value: unknown): LegalInfoView => {
  const dto = record<InfosJuridiquesDto>(value)
  const manager = dto.gerant ? record<NonNullable<InfosJuridiquesDto['gerant']>>(dto.gerant) : null
  return {
    foreignParticipation: flag(dto.participationEtrangere),
    foreignShare: number(dto.tauxParticipationEtrangere),
    manager: manager && {
      name: joinNames(manager.prenom, manager.nom),
      nationality: text(manager.nationalite),
      role: text(manager.fonction),
    },
    productTypes: Array.isArray(dto.typesProduits) ? dto.typesProduits.map(text).filter((item): item is string => item !== null) : [],
    articles: mapDocument(dto.statuts),
    traderCard: mapDocument(dto.carteCommercant),
    centralBankCertificate: mapDocument(dto.attestationBanqueCentrale),
  }
}

const mapStorage = (dto: Partial<DepotStockageDto>): StorageView => ({
  ...mapLocation(dto),
  rented: flag(dto.loue),
  leaseContract: mapDocument(dto.contratLocation),
})

const mapDelegate = (dto: Partial<DelegueDto>): DelegateView => ({
  name: joinNames(dto.prenom, dto.nom),
  email: text(dto.email),
  phone: text(dto.telephone),
  role: text(dto.fonction),
  status: text(dto.statut),
})

const mapStep = <Data>(steps: Partial<EtapeDto>[], code: DossierStepCode, mapData: (donnees: unknown) => Data): DossierStepView<Data> => {
  const step = steps.find((item) => text(item.etape)?.toUpperCase() === code)
  return {
    present: Boolean(step),
    status: statusOf(step?.statut, stepStatuses),
    motif: text(step?.motif),
    data: mapData(step?.donnees),
  }
}

export function mapDossier(payload: unknown, requestedUuid: string): DossierView {
  const dto = record<DossierDto>(payload)
  const steps = list<EtapeDto>(dto.etapes)
  const general = mapStep(steps, 'INFOS_GENERALES', mapGeneral)
  return {
    uuid: text(dto.uuid) ?? requestedUuid,
    status: statusOf(dto.statut, dossierStatuses),
    submittedAt: text(dto.dateSoumission),
    companyName: text(dto.raisonSociale) ?? general.data.legalName,
    rne: text(dto.rne) ?? general.data.rne,
    steps: {
      general,
      legal: mapStep(steps, 'INFOS_JURIDIQUES', mapLegal),
      sales: mapStep(steps, 'POINTS_VENTE', (donnees) => list<LieuDto>(donnees).map(mapLocation)),
      storage: mapStep(steps, 'DEPOTS_STOCKAGE', (donnees) => list<DepotStockageDto>(donnees).map(mapStorage)),
      delegates: mapStep(steps, 'DELEGUES', (donnees) => list<DelegueDto>(donnees).map(mapDelegate)),
    },
  }
}
