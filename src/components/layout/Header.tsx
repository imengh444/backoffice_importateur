import { useState } from 'react'
import {
  BusinessRounded,
  CloseRounded,
  DashboardRounded,
  Inventory2Rounded,
  LogoutRounded,
  MenuRounded,
  NotificationsNoneRounded,
  PersonRounded,
  TrendingUpRounded,
} from '@mui/icons-material'
import { BrandLogo } from '../BrandLogo'
import { LanguageSwitch } from '../LanguageSwitch'
import { useI18n } from '../../i18nContext'
import type { Language } from '../../i18n'
import type { Page } from '../../types'
import type { ProfilBackoffice } from '../../auth/session'
import { LIBELLES_INSTITUTION, LIBELLES_INSTITUTION_COURTS, LIBELLES_ROLE, type Institution } from '../../api/auth.enums'
import { libelle } from '../../api/dossier.enums'

type NavTarget = Exclude<Page, 'company-detail'>

type HeaderProps = {
  page: Page
  profil: ProfilBackoffice
  onNavigate: (page: NavTarget) => void
  onOpenReports: () => void
  onLanguageChange: (language: Language) => void
  onSignOut: () => void
}

export function Header({ page, profil, onNavigate, onOpenReports, onLanguageChange, onSignOut }: HeaderProps) {
  const { language, t } = useI18n()
  const [menuOpen, setMenuOpen] = useState(false)
  const roleText = libelle(LIBELLES_ROLE, profil.role, language)
  const institution = profil.institution
  const shortInstitution = institution ? LIBELLES_INSTITUTION_COURTS[institution as Institution]?.[language] ?? libelle(LIBELLES_INSTITUTION, institution, language) : ''
  const scopeText = profil.toutesInstitutions ? t('allInstitutions') : shortInstitution
  const fullScopeText = profil.toutesInstitutions ? t('allInstitutions') : libelle(LIBELLES_INSTITUTION, institution, language)
  const profileDetails = [roleText, scopeText].filter(Boolean).join(' · ')

  const isActive = (target: Page) => page === target || (target === 'companies' && page === 'company-detail')

  const navigate = (target: NavTarget) => {
    setMenuOpen(false)
    onNavigate(target)
  }

  return (
    <header className="app-header">
      <div className="header-top">
        <div className="header-brand">
          <BrandLogo />
          <div>
            <strong>{t('platform')}</strong>
            <span>{t('backoffice')} · {t('ministry')}</span>
          </div>
        </div>
        <div className="header-actions">
          <LanguageSwitch language={language} label={t('language')} onChange={onLanguageChange} />
          <button className="icon-btn notification-btn" type="button" title={t('notifications')} aria-label={t('notifications')}>
            <NotificationsNoneRounded />
          </button>
          <div className="profile" title={[profil.username || profil.email, [roleText, fullScopeText].filter(Boolean).join(' · ')].filter(Boolean).join(' — ')}>
            <span className="profile-avatar"><PersonRounded /></span>
            <span className="profile-copy">
              <strong>{profil.username || profil.email}</strong>
              {profileDetails && <small>{profileDetails}</small>}
            </span>
          </div>
          <button className="icon-btn logout-btn" type="button" title={t('signOut')} aria-label={t('signOut')} onClick={() => onSignOut()}>
            <LogoutRounded />
          </button>
          <button
            className="icon-btn mobile-menu-btn"
            type="button"
            title={t('menu')}
            aria-label={t('menu')}
            aria-expanded={menuOpen}
            aria-controls="main-nav"
            onClick={() => setMenuOpen((open) => !open)}
          >
            {menuOpen ? <CloseRounded /> : <MenuRounded />}
          </button>
        </div>
      </div>
      <nav id="main-nav" className={`main-nav ${menuOpen ? 'open' : ''}`} aria-label={t('menu')}>
        <div className="nav-inner">
          {([
            ['dashboard', DashboardRounded, t('dashboard')],
            ['companies', BusinessRounded, t('companies')],
            ['operations', Inventory2Rounded, t('operations')],
          ] as const).map(([target, Icon, label]) => (
            <button
              key={target}
              type="button"
              className={`nav-item ${isActive(target) ? 'active' : ''}`}
              aria-current={isActive(target) ? 'page' : undefined}
              onClick={() => navigate(target)}
            >
              <Icon />
              <span>{label}</span>
            </button>
          ))}
          <button
            type="button"
            className="nav-item"
            onClick={() => {
              setMenuOpen(false)
              onOpenReports()
            }}
          >
            <TrendingUpRounded />
            <span>{t('reports')}</span>
          </button>
        </div>
      </nav>
    </header>
  )
}
