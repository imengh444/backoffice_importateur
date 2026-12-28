import { authorizationHeader, endSession, getAuthState, isSessionExpired } from '../auth/session'
import { renewSession } from '../auth/renewal'
import { ApiError, fetchApi } from './transport'

export { API_BASE_URL, ApiError, readJson } from './transport'

/**
 * Single entry point for authenticated backend calls (the auth endpoints use transport.ts directly, so they never
 * trigger a refresh). Every call carries `Authorization: <tokenType> <accessToken>`. An expired token is refreshed
 * before the call; a 401 triggers a refresh and the request is retried once. If the session cannot be renewed it is
 * closed (the app redirects to /login), as it is when the retried request gets a 401 again; if the server is unreachable the error is thrown and the session kept.
 */
export async function request(path: string, init: RequestInit, retried = false): Promise<Response> {
  const session = getAuthState().session
  if (!session) throw new ApiError(401, '')

  const renewThenRetry = async () => {
    if (retried) {
      // The freshly renewed token is refused as well: the session is not usable any more.
      endSession('expired')
      throw new ApiError(401, '')
    }
    const outcome = await renewSession(session)
    if (outcome.kind === 'renewed') return request(path, init, true)
    throw new ApiError(outcome.kind === 'unavailable' ? outcome.status : 401, '')
  }

  if (isSessionExpired(session)) return renewThenRetry()
  const headers = new Headers(init.headers)
  headers.set('Authorization', authorizationHeader(session))
  try {
    return await fetchApi(path, { ...init, headers })
  } catch (error) {
    if (error instanceof ApiError && error.status === 401) return renewThenRetry()
    throw error
  }
}
