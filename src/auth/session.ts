import { useSyncExternalStore } from 'react'
import type { CodeApi } from '../api/dossier.enums'
import { estRoleBackoffice, type Institution, type RoleType } from '../api/auth.enums'

/** ProfilBackofficeResponse of the login and refresh responses. */
export type ProfilBackoffice = {
  uuid: string
  username: string
  email: string
  role: CodeApi<RoleType>
  /** Institution code; null for SUPER_ADMIN. Unknown codes are shown raw. */
  institution: CodeApi<Institution> | null
  /** true = visibility on the 3 institutions (SUPER_ADMIN). */
  toutesInstitutions: boolean
}

export type AuthSession = {
  accessToken: string
  /** Sent to /refresh and /logout; null if the server gave none (the session then simply expires). */
  refreshToken: string | null
  tokenType: string
  /** Epoch ms when the tokens were received. */
  obtainedAt: number
  /** Epoch ms computed from `expiresIn`; null when the server gave no usable value (only a 401 then triggers a refresh). */
  expiresAt: number | null
  profil: ProfilBackoffice
}

/**
 * Why there is no session:
 * - expired: the token or the refresh token is no longer valid (SESSION_EXPIREE, 401…);
 * - roleRevoked: the role no longer gives access to the back-office (PORTAIL_BACKOFFICE_REFUSE, or a refused role in the refresh response);
 * - noInstitution: the account is no longer attached to an institution (COMPTE_SANS_INSTITUTION);
 * - signedOut: the user signed out.
 */
export type SessionEnd = 'expired' | 'roleRevoked' | 'noInstitution' | 'signedOut' | null

/** The last refresh attempt could not reach the server (network error or 5xx): the session is kept and retried. */
export type RenewalIssue = { status: number | null }

export type AuthState = { session: AuthSession | null; ended: SessionEnd; renewalIssue: RenewalIssue | null }

const STORAGE_KEY = 'pni.backoffice.session'

const isString = (value: unknown): value is string => typeof value === 'string'
const isTime = (value: unknown): value is number => typeof value === 'number' && Number.isFinite(value)

function parseStoredSession(raw: unknown): AuthSession | null {
  if (!raw || typeof raw !== 'object') return null
  const { accessToken, refreshToken, tokenType, obtainedAt, expiresAt, profil } = raw as Record<string, unknown>
  if (!isString(accessToken) || !accessToken || !profil || typeof profil !== 'object') return null
  const { uuid, username, email, role, institution, toutesInstitutions } = profil as Record<string, unknown>
  if (!isString(role) || !estRoleBackoffice(role)) return null
  return {
    accessToken,
    refreshToken: isString(refreshToken) && refreshToken ? refreshToken : null,
    tokenType: isString(tokenType) ? tokenType : '',
    obtainedAt: isTime(obtainedAt) ? obtainedAt : Date.now(),
    expiresAt: isTime(expiresAt) ? expiresAt : null,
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

/**
 * Milliseconds before the proactive refresh: 30 s before `expiresAt`, or halfway through the validity when it is
 * shorter than a minute. Without a refresh token this is the expiry itself. null = no expiry known.
 */
export function refreshDelay(session: AuthSession, now = Date.now()): number | null {
  if (session.expiresAt === null) return null
  const lead = session.refreshToken ? Math.min(30_000, Math.max(session.expiresAt - session.obtainedAt, 0) / 2) : 0
  return Math.max(session.expiresAt - lead - now, 0)
}

function readStoredState(): AuthState {
  try {
    const stored = window.sessionStorage.getItem(STORAGE_KEY)
    if (!stored) return { session: null, ended: null, renewalIssue: null }
    const session = parseStoredSession(JSON.parse(stored))
    // An expired access token is kept when it can still be refreshed: the first API call (or the timer) renews it.
    if (session && (session.refreshToken || !isSessionExpired(session))) return { session, ended: null, renewalIssue: null }
    window.sessionStorage.removeItem(STORAGE_KEY)
    return { session: null, ended: session ? 'expired' : null, renewalIssue: null }
  } catch {
    return { session: null, ended: null, renewalIssue: null }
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
  if (next.session !== state.session) writeStoredSession(next.session)
  state = next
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

/** Stores a new session (login or refresh). */
export const startSession = (session: AuthSession) => setState({ session, ended: null, renewalIssue: null })

/** Forgets the tokens locally. The /logout call is made by signOut (auth/renewal.ts). */
export function endSession(reason: Exclude<SessionEnd, null>) {
  if (state.session || state.ended !== reason) setState({ session: null, ended: reason, renewalIssue: null })
}

export function setRenewalIssue(renewalIssue: RenewalIssue | null) {
  const current = state.renewalIssue
  const unchanged = renewalIssue === null ? current === null : current !== null && current.status === renewalIssue.status
  if (state.session && !unchanged) setState({ ...state, renewalIssue })
}

export const authorizationHeader = (session: AuthSession) => `${session.tokenType.trim() || 'Bearer'} ${session.accessToken}`
