// Response of GET /api/agent/{uuid}/dossier.
// ASSUMED CONTRACT: the backend has not published this shape yet. Every field is optional/nullable so that
// a partial response still renders; adjust these types and `mapDossier` (dossierMapper.ts) once it is known.
import type { DossierStepCode } from './agentDossiers'

// VALIDE and REJETE are confirmed; SOUMIS, EN_COURS and A_CORRIGER are assumed.
export type DossierStatutDto = 'SOUMIS' | 'EN_COURS' | 'A_CORRIGER' | 'VALIDE' | 'REJETE'

// VALIDEE is confirmed; EN_ATTENTE, A_CORRIGER and REJETEE are assumed.
export type EtapeStatutDto = 'EN_ATTENTE' | 'A_CORRIGER' | 'VALIDEE' | 'REJETEE'

type Text = string | null

export type DocumentDto = {
  nom?: Text
  url?: Text
  /** Size in bytes. */
  taille?: number | null
}

export type InfosGeneralesDto = {
  rne?: Text
  raisonSociale?: Text
  formeJuridique?: Text
  statutRne?: Text
  /** Result of the check against the RNE (National Business Register). */
  verifieRne?: boolean | null
  adresseSiege?: Text
  email?: Text
  telephone?: Text
  siteWeb?: Text
}

export type GerantDto = {
  nom?: Text
  prenom?: Text
  nationalite?: Text
  fonction?: Text
}

export type InfosJuridiquesDto = {
  participationEtrangere?: boolean | null
  /** Foreign shareholding, in percent. */
  tauxParticipationEtrangere?: number | null
  gerant?: GerantDto | null
  typesProduits?: string[] | null
  statuts?: DocumentDto | null
  carteCommercant?: DocumentDto | null
  /** Only required in some cases. */
  attestationBanqueCentrale?: DocumentDto | null
}

export type LieuDto = {
  gouvernorat?: Text
  adresse?: Text
  codePostal?: Text
  responsable?: Text
  telephone?: Text
}

export type PointVenteDto = LieuDto

export type DepotStockageDto = LieuDto & {
  loue?: boolean | null
  /** Required when the warehouse is rented. */
  contratLocation?: DocumentDto | null
}

export type DelegueDto = {
  nom?: Text
  prenom?: Text
  email?: Text
  telephone?: Text
  fonction?: Text
  statut?: Text
}

type EtapeBaseDto<Code extends DossierStepCode, Donnees> = {
  etape: Code
  statut?: EtapeStatutDto | string | null
  /** Correction reason sent by the agent, when the step was sent back. */
  motif?: Text
  donnees?: Donnees | null
}

export type EtapeDto =
  | EtapeBaseDto<'INFOS_GENERALES', InfosGeneralesDto>
  | EtapeBaseDto<'INFOS_JURIDIQUES', InfosJuridiquesDto>
  | EtapeBaseDto<'POINTS_VENTE', PointVenteDto[]>
  | EtapeBaseDto<'DEPOTS_STOCKAGE', DepotStockageDto[]>
  | EtapeBaseDto<'DELEGUES', DelegueDto[]>

export type DossierDto = {
  uuid?: Text
  statut?: DossierStatutDto | string | null
  /** ISO 8601 date or date-time. */
  dateSoumission?: Text
  raisonSociale?: Text
  rne?: Text
  etapes?: EtapeDto[] | null
}
