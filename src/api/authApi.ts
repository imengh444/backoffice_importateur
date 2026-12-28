import type { CodeApi } from './dossier.enums'
import { estRoleBackoffice, type Institution, type RoleType } from './auth.enums'
import { ApiError, fetchApi, readJson } from './transport'
import type { AuthSession, ProfilBackoffice } from '../auth/session'

export type LoginRequest = { identifier: string; password: string }

/** Body of POST /api/backoffice/auth/refresh and /logout. */
export type RefreshTokenRequest = { refreshToken: string }

/** ProfilBackofficeResponse (UUID → string). */
export type ProfilBackofficeResponse = {
  uuid: string
  username: string
  email: string
  role: CodeApi<RoleType>
  /** null for SUPER_ADMIN. */
  institution: CodeApi<Institution> | null
  toutesInstitutions: boolean
}

/** Response of POST /api/backoffice/auth/login (and, assumed, of /refresh). */
export type LoginResponse = {
  accessToken: string
  refreshToken: string
  tokenType: string
  /** Access-token validity in seconds. */
  expiresIn: number
  profil: ProfilBackofficeResponse
}

/** Error codes of POST /api/backoffice/auth/refresh (read by readErrorCode in transport.ts). */
export const AuthErrorCode = {
  /** 401: account suspended or disabled, all its sessions are closed (also an unknown or expired refresh token). */
  SESSION_EXPIREE: 'SESSION_EXPIREE',
  /** 403: the role is no longer a back-office role. */
  PORTAIL_BACKOFFICE_REFUSE: 'PORTAIL_BACKOFFICE_REFUSE',
  /** 403: the account is no longer attached to an institution. */
  COMPTE_SANS_INSTITUTION: 'COMPTE_SANS_INSTITUTION',
} as const
export type AuthErrorCode = (typeof AuthErrorCode)[keyof typeof AuthErrorCode]

/** Valid credentials, but the role has no access to the back-office (only AGENT and VALIDATEUR do). No session is stored. */
export class LoginRefusedError extends Error {
  readonly role: string

  constructor(role: string) {
    super(`Role ${role} is not allowed in the back-office`)
    this.name = 'LoginRefusedError'
    this.role = role
  }
}

const text = (value: unknown) => (typeof value === 'string' ? value : '')

/** Maps a login or refresh response to the stored session; throws ApiError when the payload is unusable. */
export function mapLoginResponse(raw: unknown, now = Date.now()): AuthSession {
  const body = (raw && typeof raw === 'object' ? raw : {}) as Partial<Record<keyof LoginResponse, unknown>>
  const profil = (body.profil && typeof body.profil === 'object' ? body.profil : null) as Partial<Record<keyof ProfilBackofficeResponse, unknown>> | null
  const accessToken = text(body.accessToken)
  if (!accessToken || !profil) throw new ApiError(200, 'Invalid authentication response')
  const expiresIn = typeof body.expiresIn === 'number' ? body.expiresIn : Number(body.expiresIn)
  const mappedProfil: ProfilBackoffice = {
    uuid: text(profil.uuid),
    username: text(profil.username),
    email: text(profil.email),
    role: text(profil.role),
    institution: text(profil.institution) || null,
    toutesInstitutions: profil.toutesInstitutions === true,
  }
  return {
    accessToken,
    refreshToken: text(body.refreshToken) || null,
    tokenType: text(body.tokenType),
    obtainedAt: now,
    expiresAt: Number.isFinite(expiresIn) && expiresIn > 0 ? now + expiresIn * 1000 : null,
    profil: mappedProfil,
  }
}

const jsonPost = (body: unknown, headers: Record<string, string> = {}): RequestInit => ({
  method: 'POST',
  headers: { 'Content-Type': 'application/json', Accept: 'application/json', ...headers },
  body: JSON.stringify(body),
})

/** POST /api/backoffice/auth/login. Resolves with a session to start; rejects with ApiError or LoginRefusedError. */
export async function login(credentials: LoginRequest): Promise<AuthSession> {
  const response = await fetchApi('/api/backoffice/auth/login', jsonPost({ identifier: credentials.identifier.trim(), password: credentials.password }))
  const session = mapLoginResponse(await readJson(response))
  if (!estRoleBackoffice(session.profil.role)) throw new LoginRefusedError(session.profil.role)
  return session
}

/**
 * POST /api/backoffice/auth/refresh. The response is assumed to have the login shape; a missing refreshToken keeps the
 * current one. The role check is left to the caller (auth/renewal.ts). Rejects with ApiError (status + code).
 */
export async function refreshTokens(refreshToken: string): Promise<AuthSession> {
  const body: RefreshTokenRequest = { refreshToken }
  const session = mapLoginResponse(await readJson(await fetchApi('/api/backoffice/auth/refresh', jsonPost(body))))
  return session.refreshToken ? session : { ...session, refreshToken }
}

/** POST /api/backoffice/auth/logout: closes this device's session only. Always succeeds from the caller's point of view. */
export async function logout(refreshToken: string, authorization?: string): Promise<void> {
  const body: RefreshTokenRequest = { refreshToken }
  try {
    await fetchApi('/api/backoffice/auth/logout', jsonPost(body, authorization ? { Authorization: authorization } : {}))
  } catch {
    // The backend answers OK even for an unknown token; any failure is ignored, the local tokens are cleared anyway.
  }
}
