import { mapDossier, mapDossierSummary, normalizePage } from './dossierMapper'
import type { CodeApi, EtapeDossier } from './dossier.enums'
import type { DossierSummaryView, DossierView, PageView } from '../types'
import { readJson, request } from './httpClient'

export type CorrectionStep = { etape: CodeApi<EtapeDossier>; motif: string }

export type CorrectionRequest = { etapes: CorrectionStep[]; commentaire?: string }

/**
 * URL to download/view an attachment, from its `DocumentResponse.code`.
 * TODO: the download API is not specified yet. Return its URL here once known, e.g.
 * `${API_BASE_URL}/api/agent/documents/${encodeURIComponent(code)}`; until then every download action stays disabled.
 * The /api/agent endpoints require the Bearer token, which a plain link does not send: the download will most likely
 * have to go through `request()` (httpClient) and a Blob URL.
 */
export function documentDownloadUrl(code: string | null): string | null {
  void code
  return null
}

// Dossier detail and its 5 steps. Note the path differs from the decision endpoints (/api/agent/dossiers/...).
export async function fetchDossier(uuid: string, signal?: AbortSignal): Promise<DossierView> {
  const response = await request(`/api/agent/${encodeURIComponent(uuid)}/dossier`, {
    method: 'GET',
    headers: { Accept: 'application/json' },
    signal,
  })
  return mapDossier(await readJson(response), uuid)
}

export type SortDirection = 'asc' | 'desc'

export type DossierListQuery = {
  /** StatutDossier codes; empty = every status ("Tous"). */
  statuts: string[]
  /** 0-based. */
  page: number
  size: number
  /** Sort on dateSoumission (backend default: asc). */
  direction: SortDirection
}

/** GET /api/agent/dossiers?statut=A&statut=B&page=0&size=20&sort=dateSoumission,asc */
export async function fetchDossiers(query: DossierListQuery, signal?: AbortSignal): Promise<PageView<DossierSummaryView>> {
  const params = new URLSearchParams()
  query.statuts.forEach((statut) => params.append('statut', statut))
  params.set('page', String(query.page))
  params.set('size', String(query.size))
  params.set('sort', `dateSoumission,${query.direction}`)
  const response = await request(`/api/agent/dossiers?${params}`, {
    method: 'GET',
    headers: { Accept: 'application/json' },
    signal,
  })
  return normalizePage(await readJson(response), mapDossierSummary, query)
}

async function postDecision(uuid: string, action: 'valider' | 'rejeter' | 'corriger', body: object) {
  await request(`/api/agent/dossiers/${encodeURIComponent(uuid)}/${action}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
    body: JSON.stringify(body),
  })
}

const optionalText = (value?: string) => {
  const trimmed = value?.trim()
  return trimmed ? trimmed : undefined
}

export function validerDossier(uuid: string, commentaire?: string) {
  const text = optionalText(commentaire)
  return postDecision(uuid, 'valider', text ? { commentaire: text } : {})
}

export function rejeterDossier(uuid: string, motif: string) {
  return postDecision(uuid, 'rejeter', { motif: motif.trim() })
}

export function corrigerDossier(uuid: string, request: CorrectionRequest) {
  const commentaire = optionalText(request.commentaire)
  return postDecision(uuid, 'corriger', {
    etapes: request.etapes.map(({ etape, motif }) => ({ etape, motif: motif.trim() })),
    ...(commentaire ? { commentaire } : {}),
  })
}
