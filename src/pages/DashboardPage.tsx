import { useState } from 'react'
import { Button, Typography } from '@mui/material'
import {
  ArrowForwardRounded,
  AssignmentTurnedInRounded,
  CheckCircleRounded,
  DescriptionRounded,
  FileDownloadOutlined,
  Inventory2Rounded,
  TaskAltRounded,
  TrendingUpRounded,
  WarningAmberRounded,
} from '@mui/icons-material'
import { MetricCard } from '../components/MetricCard'
import { PanelHeading } from '../components/PanelHeading'
import { EmptyChart } from '../components/EmptyChart'
import { EmptyState } from '../components/EmptyState'
import { useI18n } from '../i18nContext'
import type { Page } from '../types'

type DashboardPageProps = {
  onNavigate: (page: 'companies' | 'operations') => void
  onExport: () => void
}

// No statistics endpoint exists yet: every figure shows 0 / "—" and every chart its empty state.
export function DashboardPage({ onNavigate, onExport }: DashboardPageProps) {
  const { language, t } = useI18n()
  const [today] = useState(() => new Date())
  const formattedToday = new Intl.DateTimeFormat(language, { day: '2-digit', month: 'short', year: 'numeric' }).format(today)
  const seeAll = (page: Extract<Page, 'companies' | 'operations'>) => <button className="text-link" onClick={() => onNavigate(page)}>{t('seeAll')} <ArrowForwardRounded /></button>
  return (
    <>
      <div className="page-heading dashboard-heading">
        <div>
          <div className="eyebrow"><span className="live-dot" /> {t('today')} · {formattedToday}</div>
          <Typography variant="h1">{t('greeting')}</Typography>
          <p>{t('dashboardSubtitle')}</p>
        </div>
        <div className="heading-actions">
          <div className="period-select"><span className="period-icon"><TaskAltRounded /></span><span>{t('period')}</span></div>
          <Button variant="contained" startIcon={<FileDownloadOutlined />} onClick={() => onExport()}>{t('export')}</Button>
        </div>
      </div>

      <h2 className="section-title">{t('kpiOps')}</h2>
      <section className="metric-grid" aria-label={t('kpiOps')}>
        <MetricCard label={t('operationsReceived')} value="0" icon={<Inventory2Rounded />} tone="green" footnote={t('noData')} />
        <MetricCard label={t('toProcess')} value="0" icon={<AssignmentTurnedInRounded />} tone="amber" footnote={t('noPendingOp')} />
        <MetricCard label={t('avgDelay')} value="—" icon={<TrendingUpRounded />} tone="blue" footnote={t('notAvailable')} />
        <MetricCard label={t('approvalRate')} value="—" icon={<CheckCircleRounded />} tone="mint" footnote={t('notAvailable')} />
      </section>

      <section className="chart-grid">
        <div className="panel trend-panel">
          <PanelHeading title={t('weeklyActivity')} caption={t('weeklyCaption')} />
          <div className="chart-area"><EmptyChart text={t('noPeriodData')} /></div>
        </div>
        <div className="panel status-panel">
          <PanelHeading title={t('statusBreakdown')} caption={t('statusCaption')} />
          <div className="chart-area"><EmptyChart text={t('noStatus')} /></div>
        </div>
      </section>

      <h2 className="section-title">{t('kpiDossiers')}</h2>
      <section className="metric-grid" aria-label={t('kpiDossiers')}>
        <MetricCard label={t('needReview')} value="0" icon={<WarningAmberRounded />} tone="amber" footnote={t('noPendingDossier')} />
        <MetricCard label={t('inProgress')} value="0" icon={<TrendingUpRounded />} tone="blue" footnote={t('noInProgress')} />
        <MetricCard label={t('verified')} value="0" icon={<CheckCircleRounded />} tone="green" footnote={t('noVerification')} />
        <MetricCard label={t('toCorrect')} value="0" icon={<DescriptionRounded />} tone="amber" footnote={t('noCorrection')} />
      </section>

      <section className="panel trend-panel monthly-panel">
        <PanelHeading title={t('monthlyCompanies')} caption={t('monthlyCaption')} trailing={seeAll('companies')} />
        <div className="chart-area"><EmptyChart text={t('noMonthly')} /></div>
      </section>

      <section className="panel work-queue-panel">
        <PanelHeading title={t('workQueue')} caption={t('latestItems')} trailing={seeAll('operations')} />
        <div className="table-scroll">
          <table className="data-table queue-table">
            <thead><tr><th>{t('reference')}</th><th>{t('importer')}</th><th>{t('supplier')}</th><th>{t('submitted')}</th><th>{t('myProducts')}</th><th>{t('decision')}</th></tr></thead>
          </table>
          <EmptyState title={t('emptyOps')} text={t('emptyOpsText')} icon={<Inventory2Rounded />} />
        </div>
      </section>
    </>
  )
}
