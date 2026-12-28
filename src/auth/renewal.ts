import { AuthErrorCode, logout, refreshTokens } from '../api/authApi'
import { estRoleBackoffice } from '../api/auth.enums'
import { ApiError } from '../api/transport'
import { authorizationHeader, endSession, getAuthState, setRenewalIssue, startSession, type AuthSession } from './session'

/**
 * - renewed: a valid session is available (refreshed now, or already replaced by a newer one);
 * - ended: the session is closed (the app redirects to /login with the reason);
 * - unavailable: the server could not be reached (network or 5xx); the session is kept and refreshed on the next attempt.
 */
export type RenewOutcome = { kind: 'renewed' } | { kind: 'ended' } | { kind: 'unavailable'; status: number | null }

let inFlight: Promise<RenewOutcome> | null = null

const sameSession = (session: AuthSession) => getAuthState().session?.accessToken === session.accessToken
const currentOutcome = (): RenewOutcome => (getAuthState().session ? { kind: 'renewed' } : { kind: 'ended' })

function failureOutcome(error: unknown): RenewOutcome {
  if (!(error instanceof ApiError) || error.status === null) return { kind: 'unavailable', status: null }
  if (error.status < 400 || error.status >= 500) return { kind: 'unavailable', status: error.status }
  if (error.code === AuthErrorCode.PORTAIL_BACKOFFICE_REFUSE) endSession('roleRevoked')
  else if (error.code === AuthErrorCode.COMPTE_SANS_INSTITUTION) endSession('noInstitution')
  // SESSION_EXPIREE, any 401 and any other 4xx: the refresh token can no longer be used.
  else endSession('expired')
  return { kind: 'ended' }
}

async function refresh(session: AuthSession): Promise<RenewOutcome> {
  if (!session.refreshToken) {
    endSession('expired')
    return { kind: 'ended' }
  }
  let renewed: AuthSession
  try {
    renewed = await refreshTokens(session.refreshToken)
  } catch (error) {
    if (!sameSession(session)) return currentOutcome()
    const outcome = failureOutcome(error)
    if (outcome.kind === 'unavailable') setRenewalIssue({ status: outcome.status })
    return outcome
  }
  // Signed out or signed in again while the call was running: keep the newer state.
  if (!sameSession(session)) return currentOutcome()
  // The account is re-read on each refresh: a role change applies now.
  if (!estRoleBackoffice(renewed.profil.role)) {
    endSession('roleRevoked')
    return { kind: 'ended' }
  }
  startSession(renewed)
  return { kind: 'renewed' }
}

/**
 * Refreshes `session` (proactively before expiry, or after a 401). Single-flight: concurrent callers share one
 * /refresh call; a caller whose token was already replaced gets 'renewed' without a new call.
 */
export function renewSession(session: AuthSession): Promise<RenewOutcome> {
  if (!sameSession(session)) return Promise.resolve(currentOutcome())
  inFlight ??= refresh(session).finally(() => {
    inFlight = null
  })
  return inFlight
}

/** Clears the local tokens at once, then tells the backend (POST /logout); its result and errors are ignored. */
export function signOut() {
  const { session } = getAuthState()
  endSession('signedOut')
  if (session?.refreshToken) void logout(session.refreshToken, authorizationHeader(session))
}
