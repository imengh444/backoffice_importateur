import type { CodeApi } from './dossier.enums'
import { estRoleBackoffice, type RoleType } from './auth.enums'
import { ApiError, readJson, request } from './httpClient'
import type { AuthSession, ProfilBackoffice } from '../auth/session'

export type LoginRequest = { identifier: string; password: string }

/** ProfilBackofficeResponse (UUID → string). */
export type ProfilBackofficeResponse = {
  uuid: string
  username: string
  email: string
  role: CodeApi<RoleType>
  /** null for SUPER_ADMIN. */
  institution: CodeApi<string> | null
  toutesInstitutions: boolean
}

/** Response of POST /api/backoffice/auth/login. */
export type LoginResponse = {
  accessToken: string
  refreshToken: string
  tokenType: string
  /** Access-token validity in seconds. */
  expiresIn: number
  profil: ProfilBackofficeResponse
}

/** Valid credentials, but the role has no access to the back-office (IMPORTATEUR, DELEGUE…). No session is stored. */
export class LoginRefusedError extends Error {
  readonly role: string

  constructor(role: string) {
    super(`Role ${role} is not allowed in the back-office`)
    this.name = 'LoginRefusedError'
    this.role = role
  }
}

const text = (value: unknown) => (typeof value === 'string' ? value : '')

/** Maps the login response to the stored session; throws ApiError when the payload is unusable. */
export function mapLoginResponse(raw: unknown, now = Date.now()): AuthSession {
  const body = (raw && typeof raw === 'object' ? raw : {}) as Partial<Record<keyof LoginResponse, unknown>>
  const profil = (body.profil && typeof body.profil === 'object' ? body.profil : null) as Partial<Record<keyof ProfilBackofficeResponse, unknown>> | null
  const accessToken = text(body.accessToken)
  if (!accessToken || !profil) throw new ApiError(200, 'Invalid login response')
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
    expiresAt: Number.isFinite(expiresIn) && expiresIn > 0 ? now + expiresIn * 1000 : null,
    profil: mappedProfil,
  }
}

/** POST /api/backoffice/auth/login. Resolves with a session to start; rejects with ApiError or LoginRefusedError. */
export async function login(credentials: LoginRequest): Promise<AuthSession> {
  const response = await request('/api/backoffice/auth/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
    body: JSON.stringify({ identifier: credentials.identifier.trim(), password: credentials.password }),
  }, { auth: false })
  const session = mapLoginResponse(await readJson(response))
  if (!estRoleBackoffice(session.profil.role)) throw new LoginRefusedError(session.profil.role)
  return session
}
