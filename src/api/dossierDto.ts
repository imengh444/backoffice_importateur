// Response of GET /api/agent/{uuid}/dossier: mirror of the backend Java records `DossierDetailDtos`.
// JSON types: UUID → string, Instant → ISO-8601 date-time string, LocalDate → "YYYY-MM-DD", Long/int → number.
// Fields are typed nullable because Java records may serialise any reference field as null.

type Text = string | null
/** ISO-8601 date-time (java.time.Instant). */
type InstantString = string
/** "YYYY-MM-DD" (java.time.LocalDate). */
type LocalDateString = string

// Enum values are not published yet. Known values are listed; any other string is accepted and shown as is.
type OpenEnum<Known extends string> = Known | (string & {})

/** StatutDossier: VALIDE, REJETE and SOUMIS (list endpoint example) are confirmed. */
export type StatutDossierDto = OpenEnum<'SOUMIS' | 'VALIDE' | 'REJETE'>
/** EtapeDossier: INFOS_JURIDIQUES and POINTS_VENTE are confirmed. */
export type EtapeDossierDto = OpenEnum<'INFOS_JURIDIQUES' | 'POINTS_VENTE'>
/** StatutEtape: VALIDEE is confirmed. */
export type StatutEtapeDto = OpenEnum<'VALIDEE'>
/** StatusAccount: ACTIVE is confirmed. */
export type StatusAccountDto = OpenEnum<'ACTIVE'>

export type DossierDetailResponse = {
  uuid: string
  statut: StatutDossierDto | null
  numeroSoumission: number
  dateSoumission: InstantString | null
  /** Status and reason of each step (tab badges, previous correction reasons). */
  etapes: EtapeDecisionResponse[] | null
  /** "Informations générales" tab. */
  infosGenerales: InfosGeneralesResponse | null
  /** "Dossier juridique" tab. */
  dossierJuridique: DossierJuridiqueResponse | null
  /** "Points de vente" tab. */
  pointsVente: EmplacementResponse[] | null
  /** "Points de stockage" tab. */
  pointsStockage: DepotResponse[] | null
  /** "Utilisateurs délégués" tab. */
  utilisateurs: UtilisateursResponse | null
}

export type EtapeDecisionResponse = {
  etape: EtapeDossierDto | null
  ordre: number
  libelle: Text
  statut: StatutEtapeDto | null
  /** Reason of the latest correction request, if any. */
  commentaire: Text
  dateDecision: InstantString | null
}

// ----------------------------------------------------- informations générales

export type InfosGeneralesResponse = {
  entrepriseUuid: Text
  raisonSociale: Text
  nomCommercial: Text
  matriculeFiscale: Text
  numRegistre: Text
  rne: RneResponse | null
  cnss: CnssResponse | null
  coordonnees: CoordonneesResponse | null
}

/** "Données RNE (API)" block. */
export type RneResponse = {
  /** Last RNE synchronisation (null: never verified). */
  synchroniseLe: InstantString | null
  /** Not stored yet: always null for now. */
  formeJuridique: Text
  /** Not stored yet: always null for now. */
  statutRne: Text
  /** Not stored yet: always null for now. */
  dirigeant: Text
  adresseSiegeFr: Text
  adresseSiegeAr: Text
}

/** "Affiliation CNSS (API)" block. Not stored yet: every field is null for now. */
export type CnssResponse = {
  synchroniseLe: InstantString | null
  numeroAffiliation: Text
  statutAffiliation: Text
  effectifDeclare: number | null
}

/** "Coordonnées (saisies par l'importateur)" block. */
export type CoordonneesResponse = {
  email: Text
  telephone: Text
  siteWeb: Text
  adresse: Text
  ville: Text
  codePostal: Text
}

// ------------------------------------------------------------ dossier juridique

export type DossierJuridiqueResponse = {
  statuts: DocumentResponse | null
  participationEtrangere: Text
  participationSuperieure50: Text
  nationaliteGerant: Text
  autorisationBanqueCentrale: DocumentResponse | null
  carteCommercant: DocumentResponse | null
  typesProduits: string[] | null
  /** "Départements sélectionnés" (INSSPA, Commerce, Industrie…). */
  departements: string[] | null
}

/** Attachment. `code` identifies it for the (not yet specified) download API; there is no URL. */
export type DocumentResponse = {
  code: Text
  nom: Text
  contentType: Text
  /** Size in bytes. */
  taille: number | null
}

// ----------------------------------------------- points de vente / de stockage

export type EmplacementResponse = {
  uuid: Text
  gouvernorat: Text
  delegation: Text
  localite: Text
  adresse: Text
  codePostal: Text
  nomResponsable: Text
  cinResponsable: Text
  telephoneResponsable: Text
}

export type DepotResponse = EmplacementResponse & {
  typeDepot: Text
  /** "Entrepôt loué". */
  enLocation: boolean
  /** null when the warehouse is not rented or when the contract is missing. */
  contratLocation: DocumentResponse | null
}

// ------------------------------------------------------------- utilisateurs

export type UtilisateursResponse = {
  representantsLegaux: RepresentantLegalResponse[] | null
  delegues: DelegueResponse[] | null
}

export type RepresentantLegalResponse = {
  uuid: Text
  nomPrenomLatin: Text
  nomPrenomArabe: Text
  fonction: Text
  email: Text
  telephone: Text
  statut: StatusAccountDto | null
  /** true: certified identity (Mobile ID / e-Hawiya); false: passport to be checked. */
  identiteCertifiee: boolean
  nationalite: Text
  numeroPasseport: Text
  passeport: DocumentResponse | null
}

export type DelegueResponse = {
  uuid: Text
  nomPrenomLatin: Text
  nomPrenomArabe: Text
  email: Text
  /** "Poste". */
  fonction: Text
  /** "Statut": ACTIVE, … */
  statut: StatusAccountDto | null
  dateDebut: LocalDateString | null
  dateFin: LocalDateString | null
}

// ------------------------------------------------- GET /api/agent/dossiers (list)

/** Row of the agent dossier list (backend record `DossierResumeResponse`). */
export type DossierResumeResponse = {
  /** null when the dossier has never been opened. */
  uuid: string | null
  /** Never null, but it is the company id, not the dossier id. */
  entrepriseUuid: string
  raisonSociale: Text
  matriculeFiscale: Text
  statut: StatutDossierDto | null
  numeroSoumission: number
  dateSoumission: InstantString | null
}

/** Spring Data `Page`, classic serialisation (PageImpl). */
export type SpringPageDto<T> = {
  content: T[]
  totalElements: number
  totalPages: number
  number: number
  size: number
  numberOfElements?: number
  first?: boolean
  last?: boolean
  empty?: boolean
}

/** Spring Boot 3.3+ `PagedModel` serialisation (VIA_DTO). */
export type SpringPagedModelDto<T> = {
  content: T[]
  page: { size: number; number: number; totalElements: number; totalPages: number }
}
