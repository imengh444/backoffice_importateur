// Low-level HTTP layer shared by the authenticated client (httpClient.ts) and the auth endpoints (authApi.ts).
// It knows nothing about the session, so that the refresh logic can use it without an import cycle.

export const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || 'http://localhost:8080').replace(/\/+$/, '')

export class ApiError extends Error {
  /** HTTP status; null for a network error. */
  readonly status: number | null
  /** Business error code sent by the backend (e.g. SESSION_EXPIREE), see readErrorCode. */
  readonly code: string | null

  constructor(status: number | null, message: string, code: string | null = null) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.code = code
  }
}

const ERROR_CODE_PATTERN = /^[A-Z][A-Z0-9]*(?:_[A-Z0-9]+)+$/

/**
 * The JSON field carrying the backend error code is not specified. It is read tolerantly, in this single place:
 * the first of `code`, `error`, `erreur` and `message` whose value looks like a code (UPPER_SNAKE_CASE, e.g. SESSION_EXPIREE).
 * Spring's default `error: "Unauthorized"` is therefore not mistaken for a code.
 */
export function readErrorCode(body: unknown): string | null {
  if (!body || typeof body !== 'object') return null
  const { code, error, erreur, message } = body as Record<string, unknown>
  const candidate = [code, error, erreur, message].find((value) => typeof value === 'string' && ERROR_CODE_PATTERN.test(value.trim()))
  return typeof candidate === 'string' ? candidate.trim() : null
}

async function readErrorBody(response: Response): Promise<{ message: string; code: string | null }> {
  try {
    const text = await response.text()
    if (!text) return { message: '', code: null }
    try {
      const body: unknown = JSON.parse(text)
      if (!body || typeof body !== 'object') return { message: '', code: null }
      const { message, detail, error } = body as Record<string, unknown>
      const candidate = [message, detail, error].find((value) => typeof value === 'string' && value.trim())
      return { message: typeof candidate === 'string' ? candidate : '', code: readErrorCode(body) }
    } catch {
      return { message: text.length <= 300 ? text : '', code: null }
    }
  } catch {
    return { message: '', code: null }
  }
}

/** fetch on API_BASE_URL: a network failure becomes ApiError(null), a non-2xx response ApiError(status, message, code). */
export async function fetchApi(path: string, init: RequestInit): Promise<Response> {
  let response: Response
  try {
    response = await fetch(`${API_BASE_URL}${path}`, init)
  } catch (error) {
    if (error instanceof DOMException && error.name === 'AbortError') throw error
    throw new ApiError(null, '')
  }
  if (!response.ok) {
    const { message, code } = await readErrorBody(response)
    throw new ApiError(response.status, message, code)
  }
  return response
}

export async function readJson(response: Response) {
  try {
    return (await response.json()) as unknown
  } catch (error) {
    if (error instanceof DOMException && error.name === 'AbortError') throw error
    throw new ApiError(response.status, 'Invalid JSON response')
  }
}
