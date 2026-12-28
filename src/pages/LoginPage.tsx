import { useState, type FormEvent } from 'react'
import { Alert, Button, CircularProgress, TextField } from '@mui/material'
import { ArrowForwardRounded, ShieldRounded } from '@mui/icons-material'
import { BrandLogo } from '../components/BrandLogo'
import { LanguageSwitch } from '../components/LanguageSwitch'
import { useI18n } from '../i18nContext'
import type { Language, MessageKey } from '../i18n'
import { login, LoginRefusedError } from '../api/authApi'
import { LIBELLES_ROLE } from '../api/auth.enums'
import { libelle } from '../api/dossier.enums'
import { ApiError } from '../api/transport'
import type { AuthSession, SessionEnd } from '../auth/session'

type LoginPageProps = {
  /** Why the previous session ended, shown above the form. */
  ended: SessionEnd
  onLanguageChange: (language: Language) => void
  onSignedIn: (session: AuthSession) => void
}

type LoginFailure = { key: MessageKey; values?: Record<string, string> }

const ENDED_MESSAGES: Record<Exclude<SessionEnd, null>, { key: MessageKey; severity: 'warning' | 'info' | 'error' }> = {
  expired: { key: 'sessionExpired', severity: 'warning' },
  roleRevoked: { key: 'sessionRoleRevoked', severity: 'error' },
  noInstitution: { key: 'sessionNoInstitution', severity: 'error' },
  signedOut: { key: 'signedOut', severity: 'info' },
}

function loginFailure(error: unknown): LoginFailure {
  if (error instanceof LoginRefusedError) return { key: 'loginErrorRole', values: { role: error.role } }
  if (!(error instanceof ApiError) || error.status === null) return { key: 'apiErrorNetwork' }
  const { status } = error
  if (status < 400) return { key: 'apiErrorInvalidResponse' }
  if (status === 400 || status === 401) return { key: 'loginErrorInvalid' }
  if (status >= 500) return { key: 'apiErrorServer', values: { status: String(status) } }
  return { key: 'loginErrorUnexpected', values: { status: String(status) } }
}

export function LoginPage({ ended, onLanguageChange, onSignedIn }: LoginPageProps) {
  const { language, t } = useI18n()
  const [identifier, setIdentifier] = useState('')
  const [password, setPassword] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [failure, setFailure] = useState<LoginFailure | null>(null)

  const canSubmit = Boolean(identifier.trim() && password) && !submitting

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (!canSubmit) return
    setSubmitting(true)
    setFailure(null)
    try {
      const session = await login({ identifier, password })
      onSignedIn(session)
    } catch (error) {
      setFailure(loginFailure(error))
      setPassword('')
      setSubmitting(false)
    }
  }

  const failureText = failure
    ? Object.entries(failure.values ?? {}).reduce(
        (message, [name, value]) => message.replace(`{${name}}`, name === 'role' ? libelle(LIBELLES_ROLE, value, language) : value),
        t(failure.key),
      )
    : ''

  return (
    <div className="login-shell">
      <section className="login-visual">
        <div className="login-brand">
          <BrandLogo alt={t('ministry')} />
          <div className="login-brand-name">
            <strong>{t('platform')}</strong>
            <span>{t('platformAlt')}</span>
          </div>
        </div>
        <div className="login-copy">
          <div className="login-eyebrow">{t('loginEyebrow')}</div>
          <h1>{t('loginHeroTitle')}</h1>
          <p>{t('loginHeroText')}</p>
        </div>
      </section>
      <section className="login-panel">
        <LanguageSwitch className="login-lang light" language={language} label={t('language')} onChange={onLanguageChange} />
        <form className="login-card" onSubmit={submit} noValidate aria-busy={submitting}>
          <BrandLogo className="login-card-logo" />
          <h2>{t('loginTitle')}</h2>
          <p className="login-subtitle">{t('loginSubtitle')}</p>
          {failure ? (
            <Alert severity="error" className="login-alert" role="alert">{failureText}</Alert>
          ) : ended && (
            <Alert severity={ENDED_MESSAGES[ended].severity} className="login-alert">{t(ENDED_MESSAGES[ended].key)}</Alert>
          )}
          <TextField
            fullWidth
            required
            label={t('identifier')}
            name="identifier"
            autoComplete="username"
            size="small"
            value={identifier}
            disabled={submitting}
            error={failure?.key === 'loginErrorInvalid'}
            onChange={(event) => setIdentifier(event.target.value)}
            slotProps={{ htmlInput: { dir: 'ltr' } }}
          />
          <TextField
            fullWidth
            required
            label={t('password')}
            name="password"
            autoComplete="current-password"
            type="password"
            size="small"
            value={password}
            disabled={submitting}
            error={failure?.key === 'loginErrorInvalid'}
            onChange={(event) => setPassword(event.target.value)}
          />
          <Button fullWidth type="submit" variant="contained" className="login-submit" disabled={!canSubmit}>
            {submitting ? (
              <><CircularProgress size={18} color="inherit" /> {t('signingIn')}</>
            ) : (
              <>{t('signIn')} <ArrowForwardRounded className="login-submit-icon" /></>
            )}
          </Button>
          <div className="security-note"><ShieldRounded /><span>{t('loginNote')}</span></div>
          <small className="login-footnote">{t('ministry')} · 2026</small>
        </form>
      </section>
    </div>
  )
}
