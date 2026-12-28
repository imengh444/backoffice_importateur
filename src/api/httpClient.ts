import { authorizationHeader, getAuthState, isSessionExpired, renewOrExpire } from '../auth/session'

export const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || 'http://localhost:8080').replace(/\/+$/, '')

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

type RequestOptions = {
  /** Send the session token (default). false only for the login call itself. */
  auth?: boolean
  retried?: boolean
}

/**
 * Single entry point for backend calls. Authenticated calls carry `Authorization: <tokenType> <accessToken>`;
 * an expired session or a 401 response ends the session (the app then redirects to /login).
 */
export async function request(path: string, init: RequestInit, { auth = true, retried = false }: RequestOptions = {}): Promise<Response> {
  const session = auth ? getAuthState().session : null
  if (auth && !session) throw new ApiError(401, '')
  if (session && isSessionExpired(session)) {
    if (!retried && (await renewOrExpire(session))) return request(path, init, { auth, retried: true })
    throw new ApiError(401, '')
  }

  const headers = new Headers(init.headers)
  if (session) headers.set('Authorization', authorizationHeader(session))
  let response: Response
  try {
    response = await fetch(`${API_BASE_URL}${path}`, { ...init, headers })
  } catch (error) {
    if (error instanceof DOMException && error.name === 'AbortError') throw error
    throw new ApiError(null, '')
  }
  if (response.status === 401 && session) {
    if (!retried && (await renewOrExpire(session))) return request(path, init, { auth, retried: true })
  }
  if (!response.ok) throw new ApiError(response.status, await readServerMessage(response))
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
