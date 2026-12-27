// Single place where the GET /api/agent/{uuid}/dossier response (DossierDetailDtos) becomes the UI model.
import type {
  CnssResponse,
  CoordonneesResponse,
  DelegueResponse,
  DepotResponse,
  DocumentResponse,
  DossierDetailResponse,
  DossierResumeResponse,
  DossierJuridiqueResponse,
  EmplacementResponse,
  EtapeDecisionResponse,
  InfosGeneralesResponse,
  RepresentantLegalResponse,
  RneResponse,
  UtilisateursResponse,
} from './dossierDto'
import type {
  CodedStatus,
  DelegateView,
  DocumentView,
  DossierStepView,
  DossierSummaryView,
  DossierTab,
  DossierView,
  GeneralInfoView,
  LegalInfoView,
  LegalRepresentativeView,
  LocationView,
  PageView,
  Status,
  StorageView,
} from '../types'

// Enum values are not published yet. Confirmed: VALIDE, REJETE (StatutDossier), VALIDEE (StatutEtape),
// ACTIVE (StatusAccount). The others are assumptions; any unmapped value is displayed as its raw code.
const dossierStatuses: Record<string, Status> = {
  VALIDE: 'verified',
  REJETE: 'rejected',
  SOUMIS: 'toReview',
  EN_COURS: 'inProgress',
  A_CORRIGER: 'changes',
}

/** StatutDossier values offered by the list filter. SOUMIS, VALIDE and REJETE are confirmed; EN_COURS and A_CORRIGER are assumed. */
export const DOSSIER_STATUS_FILTERS = ['SOUMIS', 'EN_COURS', 'A_CORRIGER', 'VALIDE', 'REJETE'] as const

export const dossierStatusOf = (code: string): Status | null => dossierStatuses[code.toUpperCase()] ?? null

const stepStatuses: Record<string, Status> = {
  VALIDEE: 'verified',
  EN_ATTENTE: 'waiting',
  A_CORRIGER: 'changes',
  REJETEE: 'rejected',
}

const accountStatuses: Record<string, Status> = {
  ACTIVE: 'active',
}

/** UI tabs in the order of the 5 dossier steps. */
export const DOSSIER_TABS: DossierTab[] = ['general', 'legal', 'sales', 'storage', 'delegates']

// EtapeDossier codes per tab. INFOS_JURIDIQUES and POINTS_VENTE are confirmed, the others are guesses.
// A step whose code is not listed falls back to its position (sorted by `ordre`) when there are exactly 5 steps.
const tabStepCodes: Record<DossierTab, string[]> = {
  general: ['INFOS_GENERALES'],
  legal: ['INFOS_JURIDIQUES', 'DOSSIER_JURIDIQUE'],
  sales: ['POINTS_VENTE'],
  storage: ['POINTS_STOCKAGE', 'DEPOTS_STOCKAGE'],
  delegates: ['UTILISATEURS_DELEGUES', 'UTILISATEURS', 'DELEGUES'],
}

// The payload comes from the network: never trust the declared types blindly.
const text = (value: unknown): string | null => {
  if (typeof value === 'number' && Number.isFinite(value)) return String(value)
  if (typeof value !== 'string') return null
  const trimmed = value.trim()
  return trimmed ? trimmed : null
}
const number = (value: unknown): number | null => (typeof value === 'number' && Number.isFinite(value) ? value : null)
const record = <T extends object>(value: unknown): Partial<T> => (value && typeof value === 'object' && !Array.isArray(value) ? (value as Partial<T>) : {})
const list = <T extends object>(value: unknown): Partial<T>[] => (Array.isArray(value) ? value.map((item) => record<T>(item)) : [])
const texts = (value: unknown): string[] => (Array.isArray(value) ? value.map(text).filter((item): item is string => item !== null) : [])

const coded = (value: unknown, table: Record<string, Status>): CodedStatus => {
  const code = text(value)
  return { code, status: code ? table[code.toUpperCase()] ?? null : null }
}

const mapDocument = (value: unknown): DocumentView | null => {
  if (!value || typeof value !== 'object') return null
  const dto = record<DocumentResponse>(value)
  const document = { code: text(dto.code), name: text(dto.nom), contentType: text(dto.contentType), sizeBytes: number(dto.taille) }
  return document.code || document.name ? document : null
}

const mapGeneral = (value: unknown): GeneralInfoView => {
  const dto = record<InfosGeneralesResponse>(value)
  const rne = record<RneResponse>(dto.rne)
  const cnss = record<CnssResponse>(dto.cnss)
  const contact = record<CoordonneesResponse>(dto.coordonnees)
  return {
    companyUuid: text(dto.entrepriseUuid),
    legalName: text(dto.raisonSociale),
    tradeName: text(dto.nomCommercial),
    taxId: text(dto.matriculeFiscale),
    registryNumber: text(dto.numRegistre),
    rne: {
      syncedAt: text(rne.synchroniseLe),
      legalForm: text(rne.formeJuridique),
      rneStatus: text(rne.statutRne),
      director: text(rne.dirigeant),
      headOfficeFr: text(rne.adresseSiegeFr),
      headOfficeAr: text(rne.adresseSiegeAr),
    },
    cnss: {
      syncedAt: text(cnss.synchroniseLe),
      affiliationNumber: text(cnss.numeroAffiliation),
      affiliationStatus: text(cnss.statutAffiliation),
      declaredHeadcount: number(cnss.effectifDeclare),
    },
    contact: {
      email: text(contact.email),
      phone: text(contact.telephone),
      website: text(contact.siteWeb),
      address: text(contact.adresse),
      city: text(contact.ville),
      postalCode: text(contact.codePostal),
    },
  }
}

const mapLegal = (value: unknown): LegalInfoView => {
  const dto = record<DossierJuridiqueResponse>(value)
  return {
    articles: mapDocument(dto.statuts),
    foreignParticipation: text(dto.participationEtrangere),
    foreignParticipationOver50: text(dto.participationSuperieure50),
    managerNationality: text(dto.nationaliteGerant),
    centralBankAuthorization: mapDocument(dto.autorisationBanqueCentrale),
    traderCard: mapDocument(dto.carteCommercant),
    productTypes: texts(dto.typesProduits),
    departments: texts(dto.departements),
  }
}

const mapLocation = (dto: Partial<EmplacementResponse>): LocationView => ({
  uuid: text(dto.uuid),
  governorate: text(dto.gouvernorat),
  delegation: text(dto.delegation),
  locality: text(dto.localite),
  address: text(dto.adresse),
  postalCode: text(dto.codePostal),
  managerName: text(dto.nomResponsable),
  managerCin: text(dto.cinResponsable),
  managerPhone: text(dto.telephoneResponsable),
})

const mapStorage = (dto: Partial<DepotResponse>): StorageView => ({
  ...mapLocation(dto),
  depotType: text(dto.typeDepot),
  rented: dto.enLocation === true,
  leaseContract: mapDocument(dto.contratLocation),
})

const mapRepresentative = (dto: Partial<RepresentantLegalResponse>): LegalRepresentativeView => ({
  uuid: text(dto.uuid),
  latinName: text(dto.nomPrenomLatin),
  arabicName: text(dto.nomPrenomArabe),
  role: text(dto.fonction),
  email: text(dto.email),
  phone: text(dto.telephone),
  account: coded(dto.statut, accountStatuses),
  identityCertified: dto.identiteCertifiee === true,
  nationality: text(dto.nationalite),
  passportNumber: text(dto.numeroPasseport),
  passport: mapDocument(dto.passeport),
})

const mapDelegate = (dto: Partial<DelegueResponse>): DelegateView => ({
  uuid: text(dto.uuid),
  latinName: text(dto.nomPrenomLatin),
  arabicName: text(dto.nomPrenomArabe),
  email: text(dto.email),
  post: text(dto.fonction),
  account: coded(dto.statut, accountStatuses),
  startDate: text(dto.dateDebut),
  endDate: text(dto.dateFin),
})

const mapSteps = (value: unknown): DossierStepView[] => {
  const steps = list<EtapeDecisionResponse>(value)
    .map((dto, index) => ({ dto, index, code: text(dto.etape), order: number(dto.ordre) }))
    .filter((step): step is typeof step & { code: string } => step.code !== null)
    .sort((a, b) => (a.order ?? Number.MAX_SAFE_INTEGER) - (b.order ?? Number.MAX_SAFE_INTEGER) || a.index - b.index)

  const tabs = steps.map(({ code }) => DOSSIER_TABS.find((tab) => tabStepCodes[tab].includes(code.toUpperCase())) ?? null)
  if (steps.length === DOSSIER_TABS.length) {
    tabs.forEach((tab, index) => {
      if (tab === null && !tabs.includes(DOSSIER_TABS[index])) tabs[index] = DOSSIER_TABS[index]
    })
  }

  return steps.map(({ dto, code, order }, index) => ({
    code,
    order,
    label: text(dto.libelle),
    status: coded(dto.statut, stepStatuses),
    comment: text(dto.commentaire),
    decidedAt: text(dto.dateDecision),
    tab: tabs[index],
  }))
}

export function mapDossier(payload: unknown, requestedUuid: string): DossierView {
  const dto = record<DossierDetailResponse>(payload)
  const general = mapGeneral(dto.infosGenerales)
  const users = record<UtilisateursResponse>(dto.utilisateurs)
  return {
    uuid: text(dto.uuid) ?? requestedUuid,
    status: coded(dto.statut, dossierStatuses),
    submissionNumber: number(dto.numeroSoumission),
    submittedAt: text(dto.dateSoumission),
    companyName: general.legalName ?? general.tradeName,
    taxId: general.taxId,
    steps: mapSteps(dto.etapes),
    general,
    legal: mapLegal(dto.dossierJuridique),
    salesPoints: list<EmplacementResponse>(dto.pointsVente).map(mapLocation),
    storagePoints: list<DepotResponse>(dto.pointsStockage).map(mapStorage),
    legalRepresentatives: list<RepresentantLegalResponse>(users.representantsLegaux).map(mapRepresentative),
    delegates: list<DelegueResponse>(users.delegues).map(mapDelegate),
  }
}

// ------------------------------------------------- GET /api/agent/dossiers (list)

const count = (value: unknown, fallback: number) => {
  const parsed = number(value)
  return parsed !== null && parsed >= 0 ? Math.floor(parsed) : fallback
}

/** Accepts both Spring `Page` serialisations: classic PageImpl and Spring Boot 3.3+ PagedModel (`page: {...}`). */
export function normalizePage<T>(payload: unknown, mapItem: (item: unknown) => T | null, requested: { page: number; size: number }): PageView<T> {
  const dto = record<{ content: unknown; page: unknown; number: unknown; size: unknown; totalElements: unknown; totalPages: unknown }>(payload)
  const meta = dto.page && typeof dto.page === 'object' ? record<typeof dto>(dto.page) : dto
  const items = (Array.isArray(dto.content) ? dto.content : []).map(mapItem).filter((item): item is T => item !== null)
  const size = count(meta.size, requested.size) || requested.size
  const totalElements = count(meta.totalElements, items.length)
  return {
    items,
    page: count(meta.number, requested.page),
    size,
    totalElements,
    totalPages: count(meta.totalPages, Math.ceil(totalElements / size)),
  }
}

/** Maps one DossierResumeResponse. A null `uuid` (dossier never opened) is kept: the row is shown but cannot be opened. */
export function mapDossierSummary(value: unknown): DossierSummaryView | null {
  if (!value || typeof value !== 'object') return null
  const dto = record<DossierResumeResponse>(value)
  return {
    uuid: text(dto.uuid),
    companyUuid: text(dto.entrepriseUuid),
    companyName: text(dto.raisonSociale),
    taxId: text(dto.matriculeFiscale),
    status: coded(dto.statut, dossierStatuses),
    submissionNumber: number(dto.numeroSoumission),
    submittedAt: text(dto.dateSoumission),
  }
}
