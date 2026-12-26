import { Button, TextField } from '@mui/material'
import { ArrowForwardRounded, ShieldRounded } from '@mui/icons-material'
import { BrandLogo } from '../components/BrandLogo'
import { LanguageSwitch } from '../components/LanguageSwitch'
import { useI18n } from '../i18nContext'
import type { Language } from '../i18n'

type LoginPageProps = {
  onLanguageChange: (language: Language) => void
  onSignIn: () => void
}

export function LoginPage({ onLanguageChange, onSignIn }: LoginPageProps) {
  const { language, t } = useI18n()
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
        <form
          className="login-card"
          onSubmit={(event) => {
            event.preventDefault()
            onSignIn()
          }}
        >
          <BrandLogo className="login-card-logo" />
          <h2>{t('loginTitle')}</h2>
          <p className="login-subtitle">{t('loginSubtitle')}</p>
          <TextField fullWidth label={t('username')} name="username" autoComplete="username" size="small" />
          <TextField fullWidth label={t('password')} name="password" autoComplete="current-password" type="password" size="small" />
          <Button fullWidth type="submit" variant="contained" className="login-submit">
            {t('signIn')} <ArrowForwardRounded className="login-submit-icon" />
          </Button>
          <div className="security-note"><ShieldRounded /><span>{t('loginNote')}</span></div>
          <small className="login-footnote">{t('ministry')} · 2026</small>
        </form>
      </section>
    </div>
  )
}
