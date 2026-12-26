import { Avatar, IconButton } from '@mui/material'
import {
  BusinessRounded,
  DashboardRounded,
  Inventory2Rounded,
  MoreHorizRounded,
  ShieldRounded,
  TrendingUpRounded,
} from '@mui/icons-material'
import { BrandMark } from '../BrandMark'
import { useI18n } from '../../i18nContext'
import type { Page } from '../../types'

type SidebarProps = {
  page: Page
  onNavigate: (page: Page) => void
  onOpenReports: () => void
  onSignOut: () => void
}

export function Sidebar({ page, onNavigate, onOpenReports, onSignOut }: SidebarProps) {
  const { t } = useI18n()
  return (
    <aside className="sidebar">
      <div className="brand-lockup">
        <BrandMark />
        <div>
          <strong>{t('platform')}</strong>
          <span>{t('ministry')}</span>
        </div>
      </div>
      <div className="pilot-tag"><span /> {t('workspace')}</div>
      <div className="nav-section-label">{t('workspace')}</div>
      <nav className="side-nav" aria-label={t('workspace')}>
        {([
          ['dashboard', DashboardRounded, t('dashboard')],
          ['companies', BusinessRounded, t('companies')],
          ['operations', Inventory2Rounded, t('operations')],
        ] as const).map(([target, Icon, label]) => (
          <button
            className={`nav-item ${page === target || (target === 'companies' && page === 'company-detail') || (target === 'operations' && page === 'operation-detail') ? 'active' : ''}`}
            key={target}
            onClick={() => onNavigate(target)}
          >
            <Icon />
            <span>{label}</span>
            {target === 'operations' && <span className="nav-count">18</span>}
          </button>
        ))}
        <button className="nav-item muted-nav" onClick={() => onOpenReports()}>
          <TrendingUpRounded />
          <span>{t('reports')}</span>
        </button>
      </nav>
      <div className="sidebar-bottom">
        <div className="institution-card">
          <span className="institution-icon"><ShieldRounded /></span>
          <div><small>{t('selectInstitution')}</small><strong>{t('ministry')}</strong></div>
          <span className="institution-dot" />
        </div>
        <div className="sidebar-user">
          <Avatar className="user-avatar">AK</Avatar>
          <div className="sidebar-user-copy"><strong>{t('agent')}</strong><span>{t('role')}</span></div>
          <IconButton size="small" aria-label={t('signOut')} onClick={() => onSignOut()}><MoreHorizRounded /></IconButton>
        </div>
        <div className="sidebar-footer"><span>© 2026 {t('ministry')}</span><span className="secure-label"><ShieldRounded /> {t('secure')}</span></div>
      </div>
    </aside>
  )
}
