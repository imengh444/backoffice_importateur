export const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || 'http://localhost:8080').replace(/\/+$/, '')

// Codes confirmed by the API owner: INFOS_JURIDIQUES, POINTS_VENTE.
// INFOS_GENERALES, DEPOTS_STOCKAGE and DELEGUES are inferred and must be checked against the backend.
export const DOSSIER_STEP_CODES = [
  'INFOS_GENERALES',
  'INFOS_JURIDIQUES',
  'POINTS_VENTE',
  'DEPOTS_STOCKAGE',
  'DELEGUES',
] as const

export type DossierStepCode = (typeof DOSSIER_STEP_CODES)[number]

export type CorrectionStep = { etape: DossierStepCode; motif: string }

export type CorrectionRequest = { etapes: CorrectionStep[]; commentaire?: string }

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

async function postDecision(uuid: string, action: 'valider' | 'rejeter' | 'corriger', body: object) {
  let response: Response
  try {
    response = await fetch(`${API_BASE_URL}/api/agent/dossiers/${encodeURIComponent(uuid)}/${action}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify(body),
    })
  } catch {
    throw new ApiError(null, '')
  }
  if (!response.ok) throw new ApiError(response.status, await readServerMessage(response))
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
