import { mapDossier, mapDossierSummary, normalizePage } from './dossierMapper'
import type { DossierSummaryView, DossierView, PageView } from '../types'

export const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || 'http://localhost:8080').replace(/\/+$/, '')

// Fallback EtapeDossier codes, used only when the dossier response has no `etapes`: the correction dialog
// otherwise sends the real codes returned in `etapes[].etape`.
// Confirmed: INFOS_JURIDIQUES, POINTS_VENTE. INFOS_GENERALES, DEPOTS_STOCKAGE and DELEGUES are guesses.
export const DOSSIER_STEP_CODES = [
  'INFOS_GENERALES',
  'INFOS_JURIDIQUES',
  'POINTS_VENTE',
  'DEPOTS_STOCKAGE',
  'DELEGUES',
] as const

export type CorrectionStep = { etape: string; motif: string }

export type CorrectionRequest = { etapes: CorrectionStep[]; commentaire?: string }

/**
 * URL to download/view an attachment, from its `DocumentResponse.code`.
 * TODO: the download API is not specified yet. Return its URL here once known, e.g.
 * `${API_BASE_URL}/api/agent/documents/${encodeURIComponent(code)}`; until then every download action stays disabled.
 */
export function documentDownloadUrl(code: string | null): string | null {
  void code
  return null
}

export class ApiError extends Error {
  readonly status: number | null

  constructor(status: number | null, message: string) {
    super(message)
    this.name = 'ApiError'
    this.status = status
  }
}

async function readServerMessage(response: Response) {
  try {
    const text = await response.text()
    if (!text) return ''
    try {
      const body: unknown = JSON.parse(text)
      if (body && typeof body === 'object') {
        const { message, detail, error } = body as Record<string, unknown>
        const candidate = [message, detail, error].find((value) => typeof value === 'string' && value.trim())
        if (typeof candidate === 'string') return candidate
      }
      return ''
    } catch {
      return text.length <= 300 ? text : ''
    }
  } catch {
    return ''
  }
}

async function request(path: string, init: RequestInit) {
  let response: Response
  try {
    response = await fetch(`${API_BASE_URL}${path}`, init)
  } catch (error) {
    if (error instanceof DOMException && error.name === 'AbortError') throw error
    throw new ApiError(null, '')
  }
  if (!response.ok) throw new ApiError(response.status, await readServerMessage(response))
  return response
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

async function readJson(response: Response) {
  try {
    return (await response.json()) as unknown
  } catch (error) {
    if (error instanceof DOMException && error.name === 'AbortError') throw error
    throw new ApiError(response.status, 'Invalid JSON response')
  }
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
