import { Button, IconButton, Typography } from '@mui/material'
import {
  ArrowForwardRounded,
  AssignmentTurnedInRounded,
  CheckCircleRounded,
  ChevronLeftRounded,
  DescriptionRounded,
  FileDownloadOutlined,
  Inventory2Rounded,
  TaskAltRounded,
  TrendingUpRounded,
  WarningAmberRounded,
} from '@mui/icons-material'
import { StatusPill } from '../components/StatusPill'
import { MetricCard } from '../components/MetricCard'
import { PanelHeading } from '../components/PanelHeading'
import { ProgressCounter } from '../components/ProgressCounter'
import { useI18n } from '../i18nContext'
import { weekBars } from '../data/sampleData'
import type { OperationRecord, Page } from '../types'

type DashboardPageProps = {
  operations: OperationRecord[]
  onNavigate: (page: Page) => void
  onOpenOperation: (id: string) => void
  onExport: () => void
}

export function DashboardPage({ operations, onNavigate, onOpenOperation, onExport }: DashboardPageProps) {
  const { language, t } = useI18n()
  const formattedToday = new Intl.DateTimeFormat(language, { day: '2-digit', month: 'short', year: 'numeric' }).format(new Date(2026, 9, 21))
  return (
    <>
      <div className="page-heading dashboard-heading">
        <div>
          <div className="eyebrow"><span className="live-dot" /> {t('today')} · {formattedToday}</div>
          <Typography variant="h1">{t('greeting')}</Typography>
          <p>{t('dashboardSubtitle')}</p>
        </div>
        <div className="heading-actions">
          <div className="period-select"><span className="period-icon"><TaskAltRounded /></span><span>{t('period')}</span><ChevronLeftRounded /></div>
          <Button variant="contained" startIcon={<FileDownloadOutlined />} onClick={() => onExport()}>{t('export')}</Button>
        </div>
      </div>

      <section className="metric-grid" aria-label={t('dashboardTitle')}>
        <MetricCard label={t('operationsReceived')} value="128" change="+14%" icon={<Inventory2Rounded />} tone="green" footnote={t('period')} />
        <MetricCard label={t('toReview')} value="18" change="5 > 48 h" icon={<AssignmentTurnedInRounded />} tone="amber" footnote={t('scope')} />
        <MetricCard label={t('avgDelay')} value="3.2" suffix={language === 'ar' ? ' يوم' : language === 'fr' ? ' j' : ' days'} change="−0.4" icon={<TrendingUpRounded />} tone="blue" footnote={t('period')} />
        <MetricCard label={t('approvalRate')} value="82" suffix="%" change="+3 pts" icon={<CheckCircleRounded />} tone="mint" footnote={t('scope')} />
      </section>

      <section className="chart-grid">
        <div className="panel trend-panel">
          <PanelHeading title={t('weeklyActivity')} caption={t('weeklyCaption')} trailing={<span className="chart-total">128 <small>{t('operationsReceived')}</small></span>} />
          <div className="chart-legend"><span><i className="legend-dot received" />{t('operationsReceived')}</span><span><i className="legend-dot reviewed" />{t('handled')}</span></div>
          <div className="bar-chart" aria-label={t('weeklyActivity')}>
            {weekBars.map((week) => (
              <div className="bar-group" key={week.label}>
                <div className="bars">
                  <span className="bar received-bar" style={{ height: `${week.received}%` }} />
                  <span className="bar reviewed-bar" style={{ height: `${week.reviewed}%` }} />
                </div>
                <small>{week.label}</small>
              </div>
            ))}
          </div>
          <div className="chart-x-labels"><span>01 Sep</span><span>08 Sep</span><span>15 Sep</span><span>21 Oct</span></div>
        </div>
        <div className="panel status-panel">
          <PanelHeading title={t('statusBreakdown')} caption={t('statusCaption')} />
          <div className="donut-wrap">
            <div className="donut-chart"><div className="donut-center"><strong>128</strong><small>{t('operations')}</small></div></div>
            <div className="donut-legend">
              <span><i className="legend-dot waiting" />{t('toReview')} <b>18</b></span>
              <span><i className="legend-dot processing" />{t('inProgress')} <b>26</b></span>
              <span><i className="legend-dot approved" />{t('verified')} <b>72</b></span>
              <span><i className="legend-dot changes" />{t('needsChanges')} <b>12</b></span>
            </div>
          </div>
        </div>
      </section>

      <section className="panel company-progress-panel">
        <PanelHeading title={t('companyFiles')} caption={t('monthlyCaption')} trailing={<button className="text-link" onClick={() => onNavigate('companies')}>{t('seeAll')} <ArrowForwardRounded /></button>} />
        <div className="company-progress-grid">
          <ProgressCounter icon={<WarningAmberRounded />} label={t('needReview')} value="7" progress={18} tone="amber" />
          <ProgressCounter icon={<TrendingUpRounded />} label={t('inProgress')} value="4" progress={32} tone="blue" />
          <ProgressCounter icon={<CheckCircleRounded />} label={t('verified')} value="41" progress={78} tone="green" />
          <ProgressCounter icon={<DescriptionRounded />} label={t('needsChanges')} value="3" progress={14} tone="red" />
        </div>
      </section>

      <section className="panel work-queue-panel">
        <PanelHeading title={t('workQueue')} caption={t('latestItems')} trailing={<button className="text-link" onClick={() => onNavigate('operations')}>{t('seeAll')} <ArrowForwardRounded /></button>} />
        <div className="table-scroll">
          <table className="data-table queue-table">
            <thead><tr><th>{t('reference')}</th><th>{t('importer')}</th><th>{t('supplier')}</th><th>{t('submitted')}</th><th>{t('myProducts')}</th><th>{t('decision')}</th><th /></tr></thead>
            <tbody>{operations.slice(0, 4).map((operation) => (
              <tr key={operation.id} onClick={() => onOpenOperation(operation.id)}>
                <td><span className="ref-link">{operation.id}</span></td>
                <td><strong className="table-primary">{operation.importer}</strong></td>
                <td>{operation.supplier}</td>
                <td className="date-cell">{operation.submitted}</td>
                <td><span className="product-count">{operation.products}</span></td>
                <td><StatusPill status={operation.status} /></td>
                <td><IconButton size="small" aria-label={t('review')}><ArrowForwardRounded /></IconButton></td>
              </tr>
            ))}</tbody>
          </table>
        </div>
      </section>
    </>
  )
}
