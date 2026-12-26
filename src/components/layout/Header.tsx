import { Avatar, IconButton, Tooltip } from '@mui/material'
import {
  AccountBalanceRounded,
  ChevronLeftRounded,
  NotificationsNoneRounded,
} from '@mui/icons-material'
import { useI18n } from '../../i18nContext'
import type { Language } from '../../i18n'
import type { Page } from '../../types'

type HeaderProps = {
  page: Page
  onLanguageChange: (language: Language) => void
  onSignOut: () => void
}

export function Header({ page, onLanguageChange, onSignOut }: HeaderProps) {
  const { language, t } = useI18n()
  return (
    <header className="topbar">
      <div className="topbar-leading">
        <span className="topbar-ministry-mark"><AccountBalanceRounded /></span>
        <span className="topbar-context">{t('department')}</span>
        <span className="topbar-divider" />
        <span className="topbar-breadcrumb">{page === 'dashboard' ? t('dashboard') : page === 'companies' || page === 'company-detail' ? t('companies') : t('operations')}</span>
      </div>
      <div className="topbar-actions">
        <div className="language-switch" role="group" aria-label={t('language')}>
          {(['ar', 'fr', 'en'] as const).map((code) => (
            <button key={code} className={language === code ? 'selected' : ''} onClick={() => onLanguageChange(code)} aria-pressed={language === code}>
              {code.toUpperCase()}
            </button>
          ))}
        </div>
        <Tooltip title={t('notifications')}><IconButton className="header-icon"><NotificationsNoneRounded /></IconButton></Tooltip>
        <span className="topbar-divider compact-divider" />
        <button className="profile-button" onClick={() => onSignOut()}>
          <Avatar className="profile-avatar">AK</Avatar>
          <span className="profile-copy"><strong>{t('agent')}</strong><small>{t('role')}</small></span>
          <ChevronLeftRounded className="profile-chevron" />
        </button>
      </div>
    </header>
  )
}
