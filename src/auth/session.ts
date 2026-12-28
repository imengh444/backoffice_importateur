import { useSyncExternalStore } from 'react'
import type { CodeApi } from '../api/dossier.enums'
import { estRoleBackoffice, type RoleType } from '../api/auth.enums'

/** ProfilBackofficeResponse of POST /api/backoffice/auth/login. */
export type ProfilBackoffice = {
  uuid: string
  username: string
  email: string
  role: CodeApi<RoleType>
  /** Institution code (values not published, shown raw); null for SUPER_ADMIN. */
  institution: CodeApi<string> | null
  /** true = visibility on the 3 institutions (SUPER_ADMIN). */
  toutesInstitutions: boolean
}

export type AuthSession = {
  accessToken: string
  /** Kept for the future refresh call (see refreshSession). */
  refreshToken: string | null
  tokenType: string
  /** Epoch ms computed from `expiresIn` at login; null when the server gave no usable value (only a 401 ends it). */
  expiresAt: number | null
  profil: ProfilBackoffice
}

/** Why there is no session: the token expired / was refused (401), or the user signed out. */
export type SessionEnd = 'expired' | 'signedOut' | null

export type AuthState = { session: AuthSession | null; ended: SessionEnd }

const STORAGE_KEY = 'pni.backoffice.session'

const isString = (value: unknown): value is string => typeof value === 'string'

function parseStoredSession(raw: unknown): AuthSession | null {
  if (!raw || typeof raw !== 'object') return null
  const { accessToken, refreshToken, tokenType, expiresAt, profil } = raw as Record<string, unknown>
  if (!isString(accessToken) || !accessToken || !profil || typeof profil !== 'object') return null
  const { uuid, username, email, role, institution, toutesInstitutions } = profil as Record<string, unknown>
  if (!isString(role) || !estRoleBackoffice(role)) return null
  return {
    accessToken,
    refreshToken: isString(refreshToken) ? refreshToken : null,
    tokenType: isString(tokenType) ? tokenType : '',
    expiresAt: typeof expiresAt === 'number' && Number.isFinite(expiresAt) ? expiresAt : null,
    profil: {
      uuid: isString(uuid) ? uuid : '',
      username: isString(username) ? username : '',
      email: isString(email) ? email : '',
      role,
      institution: isString(institution) && institution ? institution : null,
      toutesInstitutions: toutesInstitutions === true,
    },
  }
}

export const isSessionExpired = (session: AuthSession, now = Date.now()) => session.expiresAt !== null && now >= session.expiresAt

function readStoredState(): AuthState {
  try {
    const stored = window.sessionStorage.getItem(STORAGE_KEY)
    if (!stored) return { session: null, ended: null }
    const session = parseStoredSession(JSON.parse(stored))
    if (session && !isSessionExpired(session)) return { session, ended: null }
    window.sessionStorage.removeItem(STORAGE_KEY)
    return { session: null, ended: session ? 'expired' : null }
  } catch {
    return { session: null, ended: null }
  }
}

function writeStoredSession(session: AuthSession | null) {
  try {
    if (session) window.sessionStorage.setItem(STORAGE_KEY, JSON.stringify(session))
    else window.sessionStorage.removeItem(STORAGE_KEY)
  } catch {
    // Storage unavailable (private mode, quota): the session only lives in memory.
  }
}

let state: AuthState = readStoredState()
const listeners = new Set<() => void>()

function setState(next: AuthState) {
  state = next
  writeStoredSession(next.session)
  listeners.forEach((listener) => listener())
}

export const getAuthState = () => state

export function subscribeAuth(listener: () => void) {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

export const useAuth = () => useSyncExternalStore(subscribeAuth, getAuthState)

export const startSession = (session: AuthSession) => setState({ session, ended: null })

/** Client-side logout / expiry: no logout endpoint is known, the tokens are simply forgotten. */
export function endSession(reason: Exclude<SessionEnd, null>) {
  if (state.session || state.ended !== reason) setState({ session: null, ended: reason })
}

export const authorizationHeader = (session: AuthSession) => `${session.tokenType.trim() || 'Bearer'} ${session.accessToken}`

/**
 * TODO: no refresh endpoint is specified yet. Once it is, call it here with `session.refreshToken`
 * and return the new session (it is then stored and the failed request is retried once).
 * Until then every expiry or 401 ends the session.
 */
async function refreshSession(session: AuthSession): Promise<AuthSession | null> {
  void session
  return null
}

/**
 * Called when `session` expired or got a 401. Does nothing if another session replaced it meanwhile.
 * Returns true when a valid session is available afterwards (renewed, or replaced by a new login).
 */
export async function renewOrExpire(session: AuthSession): Promise<boolean> {
  if (state.session?.accessToken !== session.accessToken) return state.session !== null
  const renewed = await refreshSession(session)
  if (state.session?.accessToken !== session.accessToken) return state.session !== null
  if (renewed) {
    startSession(renewed)
    return true
  }
  endSession('expired')
  return false
}
