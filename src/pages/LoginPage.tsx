import { Button, TextField } from '@mui/material'
import {
  ArrowForwardRounded,
  ShieldRounded,
} from '@mui/icons-material'
import { BrandMark } from '../components/BrandMark'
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
      <div className="login-language-switch">{(['ar', 'fr', 'en'] as const).map((code) => <button key={code} className={language === code ? 'selected' : ''} onClick={() => onLanguageChange(code)}>{code.toUpperCase()}</button>)}</div>
      <div className="login-card">
        <BrandMark />
        <span className="login-republic">{language === 'ar' ? 'الجمهورية التونسية' : language === 'fr' ? 'République Tunisienne' : 'Republic of Tunisia'}</span>
        <h1>{t('loginTitle')}</h1>
        <p>{t('loginSubtitle')}</p>
        <div className="demo-login-alert"><ShieldRounded /><span>{t('loginNote')}</span></div>
        <TextField fullWidth label={t('username')} defaultValue="amira.k" size="small" />
        <TextField fullWidth label={t('password')} defaultValue="••••••••" type="password" size="small" />
        <Button fullWidth variant="contained" onClick={() => onSignIn()}>{t('signIn')} <ArrowForwardRounded /></Button>
        <small className="login-footnote">{t('ministry')} · 2026</small>
      </div>
      <div className="login-decoration"><span /><span /><span /><span /></div>
    </div>
  )
}
