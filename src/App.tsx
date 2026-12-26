import { useEffect, useMemo, useState, type ReactNode } from 'react'
import { CacheProvider } from '@emotion/react'
import createCache from '@emotion/cache'
import { prefixer } from 'stylis'
import rtlPlugin from 'stylis-plugin-rtl'
import {
  Alert,
  Avatar,
  Button,
  Checkbox,
  Chip,
  CircularProgress,
  CssBaseline,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Divider,
  FormControl,
  FormControlLabel,
  IconButton,
  InputAdornment,
  MenuItem,
  Select,
  Snackbar,
  TextField,
  ThemeProvider,
  Tooltip,
  Typography,
  createTheme,
} from '@mui/material'
import {
  AccountBalanceRounded,
  ArrowBackRounded,
  ArrowDownwardRounded,
  ArrowForwardRounded,
  ArrowOutwardRounded,
  AssignmentTurnedInRounded,
  BusinessRounded,
  CheckCircleRounded,
  ChevronLeftRounded,
  ChevronRightRounded,
  CloseRounded,
  DashboardRounded,
  DescriptionRounded,
  DownloadRounded,
  FileDownloadOutlined,
  GroupsRounded,
  HelpOutlineRounded,
  Inventory2Rounded,
  LocalShippingRounded,
  MoreHorizRounded,
  NotificationsNoneRounded,
  PersonOutlineRounded,
  SearchRounded,
  ShieldRounded,
  StorefrontRounded,
  TaskAltRounded,
  TrendingUpRounded,
  WarehouseRounded,
  WarningAmberRounded,
} from '@mui/icons-material'
import { messages, statusLabels, type Language, type MessageKey } from './i18n'
import {
  ApiError,
  DOSSIER_STEP_CODES,
  corrigerDossier,
  rejeterDossier,
  validerDossier,
  type DossierStepCode,
} from './api/agentDossiers'
import './App.css'

type Status = keyof (typeof statusLabels)['en']
type Page = 'dashboard' | 'companies' | 'operations' | 'company-detail' | 'operation-detail'
type CompanyTab = 'general' | 'legal' | 'sales' | 'storage' | 'delegates' | 'decision'
type OperationTab = 'overview' | 'products' | 'history'

type CompanyRecord = {
  id: string
  uuid: string
  name: string
  rne: string
  submitted: string
  status: Status
  email: string
}

type DossierDecisionDialog = 'validate' | 'reject' | 'correct'

type DossierApiError = { status: number | null; detail: string }

const dossierStepLabels: Record<DossierStepCode, { label: MessageKey; description: MessageKey }> = {
  INFOS_GENERALES: { label: 'stepGeneral', description: 'stepGeneralDesc' },
  INFOS_JURIDIQUES: { label: 'stepLegal', description: 'stepLegalDesc' },
  POINTS_VENTE: { label: 'stepSales', description: 'stepSalesDesc' },
  DEPOTS_STOCKAGE: { label: 'stepStorage', description: 'stepStorageDesc' },
  DELEGUES: { label: 'stepDelegates', description: 'stepDelegatesDesc' },
}

const lockedDossierStatuses: Status[] = ['verified', 'rejected', 'changes']

type OperationRecord = {
  id: string
  submitted: string
  importer: string
  supplier: string
  products: string
  status: Status
  institution: string
  opinion: Status
  assigned: boolean
}

// Placeholder dossier UUIDs: replace with the backend's identifiers once dossiers are loaded from the API.
const initialCompanies: CompanyRecord[] = [
  { id: 'sti', uuid: '3f2b8c1e-6a4d-4f0b-9c21-7e5d8a1b2c01', name: "STÉ TUNISIENNE D'IMPORT", rne: '1234567A', submitted: '30/09/2026', status: 'toReview', email: 'contact@societe.tn' },
  { id: 'agro', uuid: '3f2b8c1e-6a4d-4f0b-9c21-7e5d8a1b2c02', name: 'AGRO DISTRIBUTION SUARL', rne: '7777777E', submitted: '29/09/2026', status: 'toReview', email: 'contact@agro.tn' },
  { id: 'def', uuid: '3f2b8c1e-6a4d-4f0b-9c21-7e5d8a1b2c03', name: 'STE DEF', rne: '3333333B', submitted: '27/09/2026', status: 'inProgress', email: 'bureau@def.tn' },
  { id: 'ghi', uuid: '3f2b8c1e-6a4d-4f0b-9c21-7e5d8a1b2c04', name: 'STE GHI', rne: '4444444D', submitted: '25/09/2026', status: 'changes', email: 'contact@ghi.tn' },
  { id: 'medimport', uuid: '3f2b8c1e-6a4d-4f0b-9c21-7e5d8a1b2c05', name: 'MEDIMPORT SARL', rne: '5555555C', submitted: '12/09/2026', status: 'verified', email: 'info@medimport.tn' },
  { id: 'abc', uuid: '3f2b8c1e-6a4d-4f0b-9c21-7e5d8a1b2c06', name: 'STE ABC', rne: '2222222A', submitted: '05/09/2026', status: 'rejected', email: 'admin@abc.tn' },
]

const initialOperations: OperationRecord[] = [
  { id: 'OP-2026-093', submitted: '30/09/2026', importer: "STÉ TUNISIENNE D'IMPORT", supplier: 'EURO SUPPLIES SPA', products: '1 / 3', status: 'toReview', institution: 'Commerce', opinion: 'waiting', assigned: false },
  { id: 'OP-2026-092', submitted: '28/09/2026', importer: "STÉ TUNISIENNE D'IMPORT", supplier: 'EURO SUPPLIES SPA', products: '2 / 2', status: 'inProgress', institution: 'Commerce', opinion: 'inProgress', assigned: true },
  { id: 'OP-2026-089', submitted: '24/09/2026', importer: 'MEDIMPORT SARL', supplier: 'TECH GLOBAL LTD', products: '1 / 2', status: 'verified', institution: 'Commerce', opinion: 'valid', assigned: true },
  { id: 'OP-2026-087', submitted: '19/09/2026', importer: 'STE ABC', supplier: 'ITALIA MACCHINE SRL', products: '1 / 1', status: 'changes', institution: 'Commerce', opinion: 'changes', assigned: true },
  { id: 'OP-2026-081', submitted: '02/09/2026', importer: 'MEDIMPORT SARL', supplier: 'NORD IMPORT SARL', products: '1 / 2', status: 'rejected', institution: 'Commerce', opinion: 'invalid', assigned: true },
  { id: 'OP-2026-078', submitted: '29/08/2026', importer: 'STE GHI', supplier: 'ASIA TRADING CO.', products: '2 / 3', status: 'inProgress', institution: 'Commerce', opinion: 'inProgress', assigned: true },
]

const rtlCache = createCache({
  key: 'mui-rtl',
  stylisPlugins: [prefixer, rtlPlugin],
})
const ltrCache = createCache({ key: 'mui' })

const institutionNames: Record<Language, string[]> = {
  en: ['Ministry of Trade', 'Ministry of Industry', 'INSSPA'],
  fr: ['Ministère du Commerce', 'Ministère de l’Industrie', 'INSSPA'],
  ar: ['وزارة التجارة', 'وزارة الصناعة', 'الهيئة الوطنية للسلامة الصحية'],
}

const weekBars = [
  { label: 'W1', received: 42, reviewed: 31 },
  { label: 'W2', received: 55, reviewed: 38 },
  { label: 'W3', received: 47, reviewed: 40 },
  { label: 'W4', received: 68, reviewed: 49 },
  { label: 'W5', received: 54, reviewed: 44 },
  { label: 'W6', received: 79, reviewed: 62 },
  { label: 'W7', received: 69, reviewed: 58 },
  { label: 'W8', received: 86, reviewed: 71 },
]

function StatusPill({ status, language }: { status: Status; language: Language }) {
  return (
    <span className={`status-pill status-${status}`}>
      <span className="status-dot" />
      {statusLabels[language][status]}
    </span>
  )
}

function BrandMark() {
  return (
    <span className="brand-mark" aria-hidden="true">
      <AccountBalanceRounded />
    </span>
  )
}

function FieldValue({ label, value, icon }: { label: string; value: string; icon?: ReactNode }) {
  return (
    <div className="field-value">
      <span>{label}</span>
      <strong>{icon}{value}</strong>
    </div>
  )
}

function App() {
  const [language, setLanguage] = useState<Language>('ar')
  const [page, setPage] = useState<Page>('dashboard')
  const [companyTab, setCompanyTab] = useState<CompanyTab>('general')
  const [operationTab, setOperationTab] = useState<OperationTab>('overview')
  const [companies, setCompanies] = useState(initialCompanies)
  const [operations, setOperations] = useState(initialOperations)
  const [companyId, setCompanyId] = useState('sti')
  const [operationId, setOperationId] = useState('OP-2026-093')
  const [companySearch, setCompanySearch] = useState('')
  const [operationSearch, setOperationSearch] = useState('')
  const [decisionFilter, setDecisionFilter] = useState('all')
  const [dialog, setDialog] = useState<'export' | DossierDecisionDialog | 'opinion' | 'correction' | 'final' | null>(null)
  const [dialogChoice, setDialogChoice] = useState<Status>('verified')
  const [correctionReason, setCorrectionReason] = useState('documents')
  const [correctionNote, setCorrectionNote] = useState('')
  const [snackbar, setSnackbar] = useState('')
  const [decisionComment, setDecisionComment] = useState('')
  const [rejectReason, setRejectReason] = useState('')
  const [rejectReasonTouched, setRejectReasonTouched] = useState(false)
  const [rejectConfirming, setRejectConfirming] = useState(false)
  const [correctionSteps, setCorrectionSteps] = useState<Partial<Record<DossierStepCode, string>>>({})
  const [submitting, setSubmitting] = useState(false)
  const [apiError, setApiError] = useState<DossierApiError | null>(null)
  const [authenticated, setAuthenticated] = useState(true)

  const rtl = language === 'ar'
  const t = (key: MessageKey) => messages[language][key]
  const formattedToday = new Intl.DateTimeFormat(language, { day: '2-digit', month: 'short', year: 'numeric' }).format(new Date(2026, 9, 21))
  const theme = useMemo(
    () =>
      createTheme({
        direction: rtl ? 'rtl' : 'ltr',
        palette: {
          mode: 'light',
          primary: { main: '#124c40', dark: '#0a342d', light: '#e8f1ed' },
          secondary: { main: '#c79243' },
          success: { main: '#32856c' },
          warning: { main: '#bd8230' },
          error: { main: '#ba5d59' },
          background: { default: '#f5f7f6', paper: '#fff' },
          text: { primary: '#20322e', secondary: '#77837f' },
        },
        typography: {
          fontFamily: rtl
            ? '"Noto Sans Arabic", "Tahoma", sans-serif'
            : '"Inter", "Segoe UI", Arial, sans-serif',
          button: { textTransform: 'none', fontWeight: 600 },
        },
        shape: { borderRadius: 12 },
      }),
    [rtl],
  )

  useEffect(() => {
    document.documentElement.lang = language
    document.documentElement.dir = rtl ? 'rtl' : 'ltr'
  }, [language, rtl])

  const currentCompany = companies.find((company) => company.id === companyId) ?? companies[0]
  const currentOperation = operations.find((operation) => operation.id === operationId) ?? operations[0]
  const filteredCompanies = companies.filter((company) => {
    const query = companySearch.trim().toLowerCase()
    const searchMatches = `${company.name} ${company.rne}`.toLowerCase().includes(query)
    const statusMatches = decisionFilter === 'all' || company.status === decisionFilter
    return searchMatches && statusMatches
  })
  const filteredOperations = operations.filter((operation) => {
    const query = operationSearch.trim().toLowerCase()
    const searchMatches = `${operation.id} ${operation.importer} ${operation.supplier}`.toLowerCase().includes(query)
    const statusMatches = decisionFilter === 'all' || operation.status === decisionFilter
    return searchMatches && statusMatches
  })

  const openCompany = (id: string) => {
    setCompanyId(id)
    setCompanyTab('general')
    setPage('company-detail')
  }

  const openOperation = (id: string) => {
    setOperationId(id)
    setOperationTab('overview')
    setPage('operation-detail')
  }

  const selectedCorrectionSteps = DOSSIER_STEP_CODES.filter((code) => correctionSteps[code] !== undefined)
  const correctionValid = selectedCorrectionSteps.length > 0 && selectedCorrectionSteps.every((code) => (correctionSteps[code] ?? '').trim() !== '')
  const dossierLocked = lockedDossierStatuses.includes(currentCompany.status)

  const openDossierDecision = (kind: DossierDecisionDialog) => {
    setDecisionComment('')
    setRejectReason('')
    setRejectReasonTouched(false)
    setRejectConfirming(false)
    setCorrectionSteps({})
    setApiError(null)
    setDialog(kind)
  }

  const closeDialog = () => {
    if (submitting) return
    setDialog(null)
  }

  const toggleCorrectionStep = (code: DossierStepCode, checked: boolean) => {
    setCorrectionSteps((steps) => {
      const next = { ...steps }
      if (checked) next[code] = steps[code] ?? ''
      else delete next[code]
      return next
    })
  }

  const describeApiError = ({ status }: DossierApiError) => {
    if (status === null) return t('apiErrorNetwork')
    if (status === 400 || status === 422) return t('apiErrorBadRequest')
    if (status === 401 || status === 403) return t('apiErrorForbidden')
    if (status === 404) return t('apiErrorNotFound')
    if (status === 409) return t('apiErrorConflict')
    return t('apiErrorServer').replace('{status}', String(status))
  }

  const submitDossierDecision = async () => {
    if (submitting || (dialog !== 'validate' && dialog !== 'reject' && dialog !== 'correct')) return
    if (dialog === 'reject' && !rejectReason.trim()) return
    if (dialog === 'correct' && !correctionValid) return
    const { id, uuid } = currentCompany
    setSubmitting(true)
    setApiError(null)
    try {
      let nextStatus: Status
      let message: MessageKey
      if (dialog === 'validate') {
        await validerDossier(uuid, decisionComment)
        nextStatus = 'verified'
        message = 'dossierValidated'
      } else if (dialog === 'reject') {
        await rejeterDossier(uuid, rejectReason)
        nextStatus = 'rejected'
        message = 'dossierRejected'
      } else {
        await corrigerDossier(uuid, {
          etapes: selectedCorrectionSteps.map((etape) => ({ etape, motif: correctionSteps[etape] ?? '' })),
          commentaire: decisionComment,
        })
        nextStatus = 'changes'
        message = 'dossierSentBack'
      }
      setCompanies((rows) => rows.map((row) => row.id === id ? { ...row, status: nextStatus } : row))
      setSnackbar(t(message))
      setDialog(null)
    } catch (error) {
      setApiError(error instanceof ApiError ? { status: error.status, detail: error.message } : { status: null, detail: '' })
    } finally {
      setSubmitting(false)
    }
  }

  const saveAction = () => {
    if (dialog === 'opinion') {
      setOperations((rows) => rows.map((row) => row.id === operationId ? { ...row, opinion: dialogChoice, status: 'inProgress' } : row))
      setSnackbar(t('decisionSaved'))
    } else if (dialog === 'correction') {
      setOperations((rows) => rows.map((row) => row.id === operationId ? { ...row, status: 'changes', opinion: 'changes' } : row))
      setSnackbar(t('correctionSent'))
    } else if (dialog === 'final') {
      setOperations((rows) => rows.map((row) => row.id === operationId ? { ...row, status: dialogChoice === 'valid' ? 'verified' : 'rejected', opinion: dialogChoice } : row))
      setSnackbar(t('decisionSaved'))
    }
    setDialog(null)
  }

  const exportCsv = () => {
    const rows = [
      [t('reference'), t('importer'), t('supplier'), t('submitted'), t('decision')],
      ...operations.map((operation) => [
        operation.id,
        operation.importer,
        operation.supplier,
        operation.submitted,
        statusLabels[language][operation.status],
      ]),
    ]
    const csv = rows.map((row) => row.map((cell) => `"${cell.replaceAll('"', '""')}"`).join(',')).join('\n')
    const url = URL.createObjectURL(new Blob([`\uFEFF${csv}`], { type: 'text/csv;charset=utf-8' }))
    const anchor = document.createElement('a')
    anchor.href = url
    anchor.download = 'importers-dashboard-demo.csv'
    anchor.click()
    URL.revokeObjectURL(url)
    setDialog(null)
  }

  const changePage = (nextPage: Page) => {
    setDecisionFilter('all')
    if (nextPage === 'company-detail' || nextPage === 'operation-detail') return
    setPage(nextPage)
  }

  const sidebar = (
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
            onClick={() => changePage(target)}
          >
            <Icon />
            <span>{label}</span>
            {target === 'operations' && <span className="nav-count">18</span>}
          </button>
        ))}
        <button className="nav-item muted-nav" onClick={() => setDialog('export')}>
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
          <IconButton size="small" aria-label={t('signOut')} onClick={() => setAuthenticated(false)}><MoreHorizRounded /></IconButton>
        </div>
        <div className="sidebar-footer"><span>© 2026 {t('ministry')}</span><span className="secure-label"><ShieldRounded /> {t('secure')}</span></div>
      </div>
    </aside>
  )

  const header = (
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
            <button key={code} className={language === code ? 'selected' : ''} onClick={() => setLanguage(code)} aria-pressed={language === code}>
              {code.toUpperCase()}
            </button>
          ))}
        </div>
        <Tooltip title={t('notifications')}><IconButton className="header-icon"><NotificationsNoneRounded /></IconButton></Tooltip>
        <span className="topbar-divider compact-divider" />
        <button className="profile-button" onClick={() => setAuthenticated(false)}>
          <Avatar className="profile-avatar">AK</Avatar>
          <span className="profile-copy"><strong>{t('agent')}</strong><small>{t('role')}</small></span>
          <ChevronLeftRounded className="profile-chevron" />
        </button>
      </div>
    </header>
  )

  const dashboard = (
    <>
      <div className="page-heading dashboard-heading">
        <div>
          <div className="eyebrow"><span className="live-dot" /> {t('today')} · {formattedToday}</div>
          <Typography variant="h1">{t('greeting')}</Typography>
          <p>{t('dashboardSubtitle')}</p>
        </div>
        <div className="heading-actions">
          <div className="period-select"><span className="period-icon"><TaskAltRounded /></span><span>{t('period')}</span><ChevronLeftRounded /></div>
          <Button variant="contained" startIcon={<FileDownloadOutlined />} onClick={() => setDialog('export')}>{t('export')}</Button>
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
        <PanelHeading title={t('companyFiles')} caption={t('monthlyCaption')} trailing={<button className="text-link" onClick={() => changePage('companies')}>{t('seeAll')} <ArrowForwardRounded /></button>} />
        <div className="company-progress-grid">
          <ProgressCounter icon={<WarningAmberRounded />} label={t('needReview')} value="7" progress={18} tone="amber" />
          <ProgressCounter icon={<TrendingUpRounded />} label={t('inProgress')} value="4" progress={32} tone="blue" />
          <ProgressCounter icon={<CheckCircleRounded />} label={t('verified')} value="41" progress={78} tone="green" />
          <ProgressCounter icon={<DescriptionRounded />} label={t('needsChanges')} value="3" progress={14} tone="red" />
        </div>
      </section>

      <section className="panel work-queue-panel">
        <PanelHeading title={t('workQueue')} caption={t('latestItems')} trailing={<button className="text-link" onClick={() => changePage('operations')}>{t('seeAll')} <ArrowForwardRounded /></button>} />
        <div className="table-scroll">
          <table className="data-table queue-table">
            <thead><tr><th>{t('reference')}</th><th>{t('importer')}</th><th>{t('supplier')}</th><th>{t('submitted')}</th><th>{t('myProducts')}</th><th>{t('decision')}</th><th /></tr></thead>
            <tbody>{operations.slice(0, 4).map((operation) => (
              <tr key={operation.id} onClick={() => openOperation(operation.id)}>
                <td><span className="ref-link">{operation.id}</span></td>
                <td><strong className="table-primary">{operation.importer}</strong></td>
                <td>{operation.supplier}</td>
                <td className="date-cell">{operation.submitted}</td>
                <td><span className="product-count">{operation.products}</span></td>
                <td><StatusPill status={operation.status} language={language} /></td>
                <td><IconButton size="small" aria-label={t('review')}><ArrowForwardRounded /></IconButton></td>
              </tr>
            ))}</tbody>
          </table>
        </div>
      </section>
    </>
  )

  const companyList = (
    <>
      <PageHeading
        kicker={t('ministry')}
        title={t('companies')}
        subtitle={t('companySubtitle')}
        icon={<BusinessRounded />}
      />
      <section className="panel list-panel">
        <div className="filter-toolbar">
          <TextField
            size="small"
            placeholder={t('searchCompany')}
            value={companySearch}
            onChange={(event) => setCompanySearch(event.target.value)}
            slotProps={{ input: { startAdornment: <InputAdornment position="start"><SearchRounded /></InputAdornment> } }}
          />
          <FormControl size="small" className="filter-select">
            <Select value={decisionFilter} onChange={(event) => setDecisionFilter(event.target.value)} aria-label={t('allDecisions')}>
              <MenuItem value="all">{t('allDecisions')}</MenuItem>
              {(['toReview', 'inProgress', 'verified', 'changes', 'rejected'] as const).map((status) => <MenuItem value={status} key={status}>{statusLabels[language][status]}</MenuItem>)}
            </Select>
          </FormControl>
          <Button variant="outlined" startIcon={<SearchRounded />}>{t('filter')}</Button>
          {decisionFilter !== 'all' || companySearch ? <button className="text-link clear-link" onClick={() => { setCompanySearch(''); setDecisionFilter('all') }}>{t('clear')}</button> : null}
          <span className="result-count">{filteredCompanies.length} {t('found')}</span>
        </div>
        <div className="table-scroll">
          <table className="data-table">
            <thead><tr><th>{t('company')}</th><th>{t('submitted')}</th><th>{t('institutions')}</th><th>{t('decision')}</th><th>{t('action')}</th></tr></thead>
            <tbody>{filteredCompanies.map((company) => (
              <tr key={company.id} onClick={() => openCompany(company.id)}>
                <td><div className="company-cell"><span className="table-icon"><BusinessRounded /></span><span><strong className="table-primary">{company.name}</strong><small>{t('rne')} · {company.rne}</small></span></div></td>
                <td className="date-cell">{company.submitted}</td>
                <td><div className="institution-tags"><Chip size="small" label={institutionNames[language][0]} /><span>+2</span></div></td>
                <td><StatusPill status={company.status} language={language} /></td>
                <td><Button size="small" variant="text" endIcon={<ArrowForwardRounded />} onClick={(event) => { event.stopPropagation(); openCompany(company.id) }}>{t('review')}</Button></td>
              </tr>
            ))}</tbody>
          </table>
          {filteredCompanies.length === 0 && <EmptyState text={t('noResults')} />}
        </div>
        <div className="pagination-row"><span>{filteredCompanies.length} {t('found')}</span><div><IconButton size="small" disabled><ChevronLeftRounded /></IconButton><button className="page-number current-page">1</button><button className="page-number">2</button><button className="page-number">3</button><IconButton size="small"><ChevronRightRounded /></IconButton></div></div>
      </section>
    </>
  )

  const companyDetail = (
    <>
      <div className="detail-back-row">
        <button className="back-link" onClick={() => changePage('companies')}><ArrowBackRounded /> {t('back')}</button>
        <span className="detail-context">{t('companies')} <ChevronRightRounded /> {currentCompany.name}</span>
      </div>
      <PageHeading
        kicker={`${t('rne')} · ${currentCompany.rne}`}
        title={currentCompany.name}
        subtitle={t('companySubtitle')}
        icon={<BusinessRounded />}
        trailing={<StatusPill status={currentCompany.status} language={language} />}
      />
      <div className="detail-tabs">
        {([
          ['general', <PersonOutlineRounded key="general" />, t('general')],
          ['legal', <DescriptionRounded key="legal" />, t('legal')],
          ['sales', <StorefrontRounded key="sales" />, t('sales')],
          ['storage', <WarehouseRounded key="storage" />, t('storage')],
          ['delegates', <GroupsRounded key="delegates" />, t('delegates')],
          ['decision', <AssignmentTurnedInRounded key="decision" />, t('myDecision')],
        ] as const).map(([tab, icon, label]) => <button key={tab} className={companyTab === tab ? 'selected' : ''} onClick={() => setCompanyTab(tab)}>{icon}{label}</button>)}
      </div>
      <div className="detail-layout">
        <div className="detail-main">
          {companyTab === 'general' && (
            <>
              <div className="panel detail-panel">
                <PanelHeading title={t('general')} caption={t('registry')} trailing={<span className="sync-label"><CheckCircleRounded /> {t('synced')}</span>} />
                <div className="fields-grid">
                  <FieldValue label={t('rne')} value={currentCompany.rne} />
                  <FieldValue label={t('legalName')} value={currentCompany.name} />
                  <FieldValue label={t('legalForm')} value="SARL" />
                  <FieldValue label={t('rneStatus')} value={language === 'ar' ? 'نشط' : language === 'fr' ? 'En activité' : 'Active'} />
                  <FieldValue label={t('representative')} value="Foulen Ben Foulen · Gérant" />
                  <FieldValue label={t('headOffice')} value="15, Rue du Lac Léman, Tunis 1053" />
                </div>
              </div>
              <div className="panel detail-panel">
                <PanelHeading title={t('cnss')} caption="CNSS · API" trailing={<span className="sync-label"><CheckCircleRounded /> {t('active')}</span>} />
                <div className="fields-grid">
                  <FieldValue label={t('cnss')} value="123456-78" />
                  <FieldValue label={t('employees')} value={language === 'ar' ? '24 عاملاً' : language === 'fr' ? '24 salariés' : '24 employees'} />
                </div>
              </div>
              <div className="panel detail-panel">
                <PanelHeading title={t('contact')} caption={t('dataDemo')} />
                <div className="fields-grid">
                  <FieldValue label={t('email')} value={currentCompany.email} />
                  <FieldValue label={t('phone')} value="+216 71 555 220" />
                  <FieldValue label={t('website')} value="www.societetunisinneimport.tn" />
                </div>
              </div>
            </>
          )}
          {companyTab === 'legal' && (
            <div className="panel detail-panel">
              <PanelHeading title={t('companyDocuments')} caption={t('dataDemo')} trailing={<span className="document-counter">2 / 2</span>} />
              <DocumentRow name="statuts_societe.pdf" size="1.2 Mo" status="verified" language={language} />
              <DocumentRow name="autorisation_bct.pdf" size="820 Ko" status="verified" language={language} />
              <Divider />
              <div className="fields-grid question-grid">
                <FieldValue label={t('foreignShare')} value={`${t('yes')} · 12 %`} />
                <FieldValue label={t('representative')} value="Marocaine" />
                <FieldValue label={t('product')} value={language === 'ar' ? 'منتجات صناعية وغذائية' : language === 'fr' ? 'Produits industriels et agroalimentaires' : 'Industrial and food products'} />
              </div>
            </div>
          )}
          {companyTab === 'sales' && (
            <div className="panel detail-panel"><PanelHeading title={t('sales')} caption="2" />
              <LocationCard title={`${t('sales')} 1`} governorate="Tunis" address="15, Rue du Lac Léman" postal="1053" manager="Sami Haddad" labels={{ address: t('salesAddress'), postalCode: t('postalCode'), manager: t('manager'), phone: t('phone') }} />
              <LocationCard title={`${t('sales')} 2`} governorate="Sfax" address="Route de Tunis km 4" postal="3027" manager="Rim Kallel" labels={{ address: t('salesAddress'), postalCode: t('postalCode'), manager: t('manager'), phone: t('phone') }} />
            </div>
          )}
          {companyTab === 'storage' && (
            <div className="panel detail-panel"><PanelHeading title={t('storage')} caption="1" />
              <LocationCard title={`${t('store')} 1`} governorate="Ben Arous" address="Zone industrielle, lot 12" postal="2013" manager="Hatem Jlassi" labels={{ address: t('salesAddress'), postalCode: t('postalCode'), manager: t('manager'), phone: t('phone') }} />
              <DocumentRow name="contrat_location.pdf" size="540 Ko" status="verified" language={language} />
            </div>
          )}
          {companyTab === 'delegates' && (
            <div className="panel detail-panel"><PanelHeading title={t('delegates')} caption="3" />
              <div className="table-scroll"><table className="data-table"><thead><tr><th>{t('contact')}</th><th>{t('email')}</th><th>{t('role')}</th><th>{t('decision')}</th></tr></thead>
                <tbody>
                  {[
                    ['Sami Ben Ali', 'sami@example.com', t('delegateIT'), 'active'],
                    ['Leyla Trabelsi', 'leyla@example.com', t('delegateLogistics'), 'active'],
                    ['Moez Gharbi', 'moez@example.com', t('delegateAccountant'), 'pending'],
                  ].map(([name, email, role, status]) => <tr key={email}><td><strong className="table-primary">{name}</strong></td><td>{email}</td><td>{role}</td><td><StatusPill status={status === 'active' ? 'verified' : 'waiting'} language={language} /></td></tr>)}
                </tbody></table></div>
              <div className="representative-card"><Avatar className="delegate-avatar">FB</Avatar><div><small>{t('representative')}</small><strong>Foulen Ben Foulen</strong><span>{t('manager')} · {t('mobileIdCertified')}</span></div><Chip size="small" color="success" label={t('verified')} /></div>
            </div>
          )}
          {companyTab === 'decision' && (
            <div className="panel detail-panel decision-panel">
              <PanelHeading title={t('decisionTitle')} caption={t('ministry')} trailing={<StatusPill status={currentCompany.status} language={language} />} />
              <div className="decision-summary"><span className="decision-icon"><ShieldRounded /></span><div><strong>{currentCompany.name}</strong><p>{t('decisionHint')}</p></div></div>
              <div className="automatic-checks"><strong>{language === 'ar' ? 'الفحوصات الآلية' : language === 'fr' ? 'Contrôles automatiques' : 'Automated checks'}</strong>
                <span><CheckCircleRounded /> {t('rneStatus')} · {t('active')}</span><span><CheckCircleRounded /> {t('cnss')} · {t('active')}</span><span><CheckCircleRounded /> {t('representative')} · {t('verified')}</span>
              </div>
              {dossierLocked && <Alert severity={currentCompany.status === 'changes' ? 'warning' : 'info'} className="decision-locked">{currentCompany.status === 'changes' ? t('decisionLockedChanges') : t('decisionLockedFinal')}</Alert>}
              <div className="decision-actions">
                <Button variant="contained" disabled={dossierLocked} onClick={() => openDossierDecision('validate')} startIcon={<CheckCircleRounded />}>{t('agentValidate')}</Button>
                <Button variant="outlined" color="warning" disabled={dossierLocked} onClick={() => openDossierDecision('correct')} startIcon={<DescriptionRounded />}>{t('agentCorrect')}</Button>
                <Button variant="text" color="error" disabled={dossierLocked} onClick={() => openDossierDecision('reject')} startIcon={<CloseRounded />}>{t('agentReject')}</Button>
              </div>
            </div>
          )}
        </div>
        <aside className="detail-aside">
          <div className="panel aside-panel">
            <div className="aside-section-title"><span className="aside-title-icon"><ShieldRounded /></span><div><small>{t('institution')}</small><strong>{t('ministry')}</strong></div></div>
            <Divider />
            <div className="aside-info-row"><span>{t('companyState')}</span><StatusPill status={currentCompany.status} language={language} /></div>
            <div className="aside-info-row"><span>{t('submitted')}</span><strong>{currentCompany.submitted}</strong></div>
            <div className="aside-info-row"><span>{t('dataDemo')}</span><strong>RNE · CNSS</strong></div>
            <div className="aside-note"><HelpOutlineRounded /><span>{t('decisionHint')}</span></div>
          </div>
          <div className="panel aside-panel help-panel">
            <span className="help-shield"><ShieldRounded /></span><strong>{language === 'ar' ? 'بيانات محمية' : language === 'fr' ? 'Périmètre sécurisé' : 'Secure scope'}</strong>
            <p>{t('restrictedData')}</p>
          </div>
        </aside>
      </div>
    </>
  )

  const operationList = (
    <>
      <PageHeading kicker={t('ministry')} title={t('operations')} subtitle={t('operationSubtitle')} icon={<Inventory2Rounded />} />
      <section className="panel list-panel">
        <div className="filter-toolbar operations-filter">
          <TextField size="small" placeholder={t('searchOperation')} value={operationSearch} onChange={(event) => setOperationSearch(event.target.value)} slotProps={{ input: { startAdornment: <InputAdornment position="start"><SearchRounded /></InputAdornment> } }} />
          <FormControl size="small" className="filter-select"><Select value={decisionFilter} onChange={(event) => setDecisionFilter(event.target.value)} aria-label={t('allDecisions')}><MenuItem value="all">{t('allDecisions')}</MenuItem>{(['toReview', 'inProgress', 'verified', 'changes', 'rejected'] as const).map((status) => <MenuItem value={status} key={status}>{statusLabels[language][status]}</MenuItem>)}</Select></FormControl>
          <FormControl size="small" className="filter-select institution-select"><Select value="trade" aria-label={t('allInstitutions')}><MenuItem value="trade">{t('ministry')}</MenuItem><MenuItem value="all">{t('allInstitutions')}</MenuItem></Select></FormControl>
          <Button variant="outlined" startIcon={<SearchRounded />}>{t('filter')}</Button>
          {decisionFilter !== 'all' || operationSearch ? <button className="text-link clear-link" onClick={() => { setOperationSearch(''); setDecisionFilter('all') }}>{t('clear')}</button> : null}
          <span className="result-count">{filteredOperations.length} {t('found')}</span>
        </div>
        <div className="scope-banner"><ShieldRounded /><span>{language === 'ar' ? '128 عملية تتضمن منتجات ضمن نطاق مؤسستك · بيانات المؤسسات الأخرى غير متاحة' : language === 'fr' ? '128 opérations comportant des produits de mon périmètre · les pièces des autres institutions sont protégées' : '128 operations include products in your scope · other institutions’ product files are restricted'}</span><button aria-label={t('close')}><CloseRounded /></button></div>
        <div className="table-scroll">
          <table className="data-table operations-table">
            <thead><tr><th>{t('reference')} / {t('submitted')}</th><th>{t('importer')}</th><th>{t('supplier')}</th><th>{t('myProducts')}</th><th>{t('institutions')}</th><th>{t('decision')}</th><th>{t('action')}</th></tr></thead>
            <tbody>{filteredOperations.map((operation) => (
              <tr key={operation.id} onClick={() => openOperation(operation.id)}>
                <td><span className="ref-link">{operation.id}</span><small className="cell-subline">{operation.submitted}</small></td>
                <td><strong className="table-primary">{operation.importer}</strong><small className="cell-subline">RNE 1234567A</small></td>
                <td>{operation.supplier}</td>
                <td><span className="product-count">{operation.products}</span></td>
                <td><div className="institution-stack"><span><i className="inst-dot trade-dot" />{t('ministry')}<StatusPill status={operation.status} language={language} /></span><span><i className="inst-dot insspa-dot" />INSSPA <StatusPill status="verified" language={language} /></span></div></td>
                <td><StatusPill status={operation.status} language={language} /></td>
                <td><Button size="small" variant="text" endIcon={<ArrowForwardRounded />} onClick={(event) => { event.stopPropagation(); openOperation(operation.id) }}>{operation.assigned ? t('review') : t('takeCharge')}</Button></td>
              </tr>
            ))}</tbody>
          </table>
          {filteredOperations.length === 0 && <EmptyState text={t('noResults')} />}
        </div>
        <div className="pagination-row"><span>{filteredOperations.length} {t('found')}</span><div><IconButton size="small" disabled><ChevronLeftRounded /></IconButton><button className="page-number current-page">1</button><button className="page-number">2</button><button className="page-number">3</button><IconButton size="small"><ChevronRightRounded /></IconButton></div></div>
      </section>
    </>
  )

  const operationDetail = (
    <>
      <div className="detail-back-row">
        <button className="back-link" onClick={() => changePage('operations')}><ArrowBackRounded /> {t('back')}</button>
        <span className="detail-context">{t('operations')} <ChevronRightRounded /> {currentOperation.id}</span>
      </div>
      <PageHeading kicker={t('ministry')} title={`${t('operationTitle')} ${currentOperation.id}`} subtitle={t('operationSubtitle')} icon={<Inventory2Rounded />} trailing={<StatusPill status={currentOperation.status} language={language} />} />
      {!currentOperation.assigned && <div className="take-charge-banner"><span className="take-charge-icon"><AssignmentTurnedInRounded /></span><div><strong>{t('takeCharge')}</strong><p>{t('takeChargeHint')}</p></div><Button variant="contained" onClick={() => { setOperations((rows) => rows.map((row) => row.id === operationId ? { ...row, assigned: true, status: 'inProgress' } : row)); setSnackbar(t('chargeSaved')) }}>{t('takeCharge')}</Button></div>}
      <div className="detail-tabs operation-tabs">
        {([
          ['overview', <DescriptionRounded key="overview" />, t('overview')],
          ['products', <Inventory2Rounded key="products" />, `${t('productTab')} (1)`],
          ['history', <TaskAltRounded key="history" />, t('history')],
        ] as const).map(([tab, icon, label]) => <button key={tab} className={operationTab === tab ? 'selected' : ''} onClick={() => setOperationTab(tab)}>{icon}{label}</button>)}
      </div>
      <div className="detail-layout operation-detail-layout">
        <div className="detail-main">
          {operationTab === 'overview' && (
            <>
              <div className="panel detail-panel">
                <PanelHeading title={t('company')} caption={t('dataDemo')} trailing={<span className="sync-label"><CheckCircleRounded /> {t('verified')}</span>} />
                <div className="fields-grid">
                  <FieldValue label={t('legalName')} value={currentOperation.importer} />
                  <FieldValue label={t('rne')} value="1234567A" />
                  <FieldValue label={t('representative')} value="Foulen Ben Foulen" />
                  <FieldValue label={t('companyState')} value={statusLabels[language].verified} />
                </div>
              </div>
              <div className="panel detail-panel">
                <PanelHeading title={t('operationTitle')} caption={currentOperation.id} />
                <div className="fields-grid">
                  <FieldValue label={t('invoice')} value="PF-2026-000312" />
                  <FieldValue label={t('invoiceDate')} value="20/08/2026" />
                  <FieldValue label={t('amount')} value="10 000,00 EUR" />
                  <FieldValue label={t('submitted')} value={currentOperation.submitted} />
                </div>
              </div>
              <div className="panel detail-panel">
                <PanelHeading title={t('supplier')} caption="EURO SUPPLIES SPA" trailing={<span className="sync-label"><CheckCircleRounded /> {t('verifiedSupplier')}</span>} />
                <div className="fields-grid">
                  <FieldValue label={t('exporter')} value={currentOperation.supplier} />
                  <FieldValue label={t('country')} value={language === 'ar' ? 'إيطاليا' : language === 'fr' ? 'Italie' : 'Italy'} />
                  <FieldValue label={t('institution')} value={t('ministry')} />
                  <FieldValue label={t('decision')} value={statusLabels[language][currentOperation.status]} />
                </div>
              </div>
            </>
          )}
          {operationTab === 'products' && (
            <>
              <div className="panel detail-panel product-review-card">
                <PanelHeading title={`${t('product')} 1 · 9503 00 00 000`} caption={t('ministry')} trailing={<StatusPill status={currentOperation.opinion} language={language} />} />
                <div className="product-title"><span className="product-icon"><LocalShippingRounded /></span><div><strong>{language === 'ar' ? 'ألعاب تركيب للأطفال (3 سنوات فما فوق)' : language === 'fr' ? 'Jouets de construction pour enfants (3 ans et +)' : 'Construction toys for children (age 3+)'}</strong><small>{t('description')}</small></div></div>
                <div className="fields-grid product-fields">
                  <FieldValue label={t('quantity')} value={language === 'ar' ? '١٬٢٠٠ وحدة' : language === 'fr' ? '1 200 unités' : '1,200 units'} />
                  <FieldValue label={t('value')} value="2 400,00 EUR" />
                </div>
                <Divider />
                <div className="technical-files"><strong>{t('technicalFile')}</strong><DocumentRow name="maquette_produit.pdf" size="1.4 Mo" status="verified" language={language} compact /><DocumentRow name="certificat_conformite.pdf" size="720 Ko" status="verified" language={language} compact /><DocumentRow name="rapport_analyse.pdf" size="2.1 Mo" status="verified" language={language} compact /></div>
                <div className="product-actions">
                  <div><small>{t('myOpinion')}</small><StatusPill status={currentOperation.opinion} language={language} /></div>
                  <Button variant="contained" onClick={() => { setDialogChoice('valid'); setDialog('opinion') }}>{t('makeDecision')}</Button>
                  <Button variant="outlined" color="warning" onClick={() => setDialog('correction')}>{t('correction')}</Button>
                </div>
              </div>
              <div className="scope-banner restricted-banner"><ShieldRounded /><span><strong>{t('otherProducts')} · 2</strong> — {t('restrictedData')}</span></div>
            </>
          )}
          {operationTab === 'history' && (
            <div className="panel detail-panel history-panel">
              <PanelHeading title={t('history')} caption={t('ministry')} />
              <div className="timeline">
                {([
                  [t('timelineSubmitted'), '30/09/2026 · 10:42', 'Foulen Ben Foulen', 'complete'],
                  [t('timelineVerified'), '30/09/2026 · 10:42', 'Système', 'complete'],
                  [t('timelineAssigned'), '01/10/2026 · 09:05', 'Amira K.', 'complete'],
                  [t('timelineReview'), '02/10/2026 · 14:20', 'Amira K.', 'warning'],
                  [t('correction'), '02/10/2026 · 15:02', 'Amira K.', 'warning'],
                  [t('timelineDecision'), '07/10/2026 · 10:20', 'Amira K.', 'current'],
                ] as const).map(([title, time, actor, tone]) => <div className={`timeline-item ${tone}`} key={title}><span className="timeline-marker">{tone === 'complete' || tone === 'current' ? <CheckCircleRounded /> : <WarningAmberRounded />}</span><div><strong>{title}</strong><small>{time} · {actor}</small></div></div>)}
              </div>
              <p className="muted-caption">{language === 'ar' ? 'تظهر هنا أحداث وزارة التجارة والأحداث المشتركة فقط.' : language === 'fr' ? 'Seuls les événements du Ministère du Commerce et les événements communs sont affichés.' : 'Only Ministry of Trade and shared events are shown.'}</p>
            </div>
          )}
        </div>
        <aside className="detail-aside">
          <div className="panel aside-panel">
            <div className="aside-section-title"><span className="aside-title-icon"><ShieldRounded /></span><div><small>{t('institution')}</small><strong>{t('ministry')}</strong></div></div>
            <Divider />
            <div className="aside-info-row"><span>{t('myDecision')}</span><StatusPill status={currentOperation.status} language={language} /></div>
            <div className="aside-info-row"><span>{t('myProducts')}</span><strong>{currentOperation.products}</strong></div>
            <div className="aside-info-row"><span>{t('assigned')}</span><strong>{currentOperation.assigned ? t('agent') : t('notAssigned')}</strong></div>
            <div className="aside-note"><HelpOutlineRounded /><span>{t('decisionHint')}</span></div>
          </div>
          <div className="panel aside-panel action-aside">
            <span className="aside-title-icon"><AssignmentTurnedInRounded /></span><strong>{t('decisionTitle')}</strong><p>{t('decisionHint')}</p>
            <Button fullWidth variant="contained" disabled={!currentOperation.assigned} onClick={() => { setDialogChoice('valid'); setDialog('final') }}>{t('confirmDecision')}</Button>
          </div>
        </aside>
      </div>
    </>
  )

  const renderDialog = () => {
    if (dialog === null) return null
    if (dialog === 'export') {
      return (
        <Dialog open onClose={() => setDialog(null)} fullWidth maxWidth="xs">
          <DialogTitle className="modal-title">{t('exportReady')}<IconButton onClick={() => setDialog(null)}><CloseRounded /></IconButton></DialogTitle>
          <DialogContent><div className="export-modal-icon"><DownloadRounded /></div><p className="modal-copy">{t('exportDescription')}</p><div className="export-summary"><span>{t('period')}</span><strong>01/10/2026 — 21/10/2026</strong><span>{t('scope')}</span><strong>{t('ministry')}</strong></div></DialogContent>
          <DialogActions><Button onClick={() => setDialog(null)}>{t('close')}</Button><Button variant="contained" startIcon={<DownloadRounded />} onClick={exportCsv}>{t('download')}</Button></DialogActions>
        </Dialog>
      )
    }
    if (dialog === 'validate' || dialog === 'reject' || dialog === 'correct') {
      const progress = <CircularProgress size={14} color="inherit" />
      const errorAlert = apiError && (
        <Alert severity="error" className="dossier-api-error">
          {describeApiError(apiError)}
          {apiError.detail && <small className="dossier-api-detail">{t('serverMessage')}: {apiError.detail}</small>}
        </Alert>
      )
      const title = dialog === 'validate' ? t('validateTitle') : dialog === 'reject' ? t('rejectTitle') : t('correctTitle')
      const commentField = (
        <>
          <label className="modal-field-label" htmlFor="dossier-comment">{t('commentLabel')}</label>
          <TextField id="dossier-comment" fullWidth multiline minRows={2} disabled={submitting} placeholder={t('commentPlaceholder')} value={decisionComment} onChange={(event) => setDecisionComment(event.target.value)} />
        </>
      )
      return (
        <Dialog open onClose={closeDialog} fullWidth maxWidth="sm">
          <DialogTitle className="modal-title">{title}<IconButton onClick={closeDialog} disabled={submitting} aria-label={t('close')}><CloseRounded /></IconButton></DialogTitle>
          <DialogContent>
            <p className="modal-copy"><strong>{currentCompany.name}</strong> · {t('rne')} {currentCompany.rne}</p>
            {dialog === 'validate' && <>
              <p className="modal-copy">{t('validateHint')}</p>
              {commentField}
            </>}
            {dialog === 'reject' && (rejectConfirming ? <>
              <Alert severity="error" icon={<WarningAmberRounded />}>{t('rejectConfirmQuestion')}<small className="dossier-api-detail">{t('rejectWarning')}</small></Alert>
              <label className="modal-field-label">{t('rejectReasonLabel')}</label>
              <blockquote className="reject-reason-quote">{rejectReason.trim()}</blockquote>
            </> : <>
              <Alert severity="warning" icon={<WarningAmberRounded />}>{t('rejectWarning')}</Alert>
              <label className="modal-field-label" htmlFor="reject-reason">{t('rejectReasonLabel')}</label>
              <TextField
                id="reject-reason"
                fullWidth
                multiline
                minRows={3}
                required
                placeholder={t('rejectReasonPlaceholder')}
                value={rejectReason}
                onChange={(event) => setRejectReason(event.target.value)}
                onBlur={() => setRejectReasonTouched(true)}
                error={rejectReasonTouched && !rejectReason.trim()}
                helperText={rejectReasonTouched && !rejectReason.trim() ? t('rejectReasonRequired') : ' '}
              />
            </>)}
            {dialog === 'correct' && <>
              <p className="modal-copy">{t('correctHint')}</p>
              <label className="modal-field-label">{t('stepsLabel')}</label>
              <div className="correction-steps">
                {DOSSIER_STEP_CODES.map((code, index) => {
                  const checked = correctionSteps[code] !== undefined
                  const motif = correctionSteps[code] ?? ''
                  return (
                    <div className={`correction-step ${checked ? 'checked' : ''}`} key={code}>
                      <FormControlLabel
                        disabled={submitting}
                        control={<Checkbox size="small" checked={checked} onChange={(event) => toggleCorrectionStep(code, event.target.checked)} />}
                        label={<span className="correction-step-copy"><strong>{index + 1}. {t(dossierStepLabels[code].label)}</strong><small>{t(dossierStepLabels[code].description)}</small></span>}
                      />
                      {checked && (
                        <TextField
                          fullWidth
                          size="small"
                          required
                          multiline
                          disabled={submitting}
                          label={t('stepReasonLabel')}
                          placeholder={t('stepReasonPlaceholder')}
                          value={motif}
                          onChange={(event) => setCorrectionSteps((steps) => ({ ...steps, [code]: event.target.value }))}
                          error={!motif.trim()}
                          helperText={!motif.trim() ? t('stepReasonRequired') : ' '}
                        />
                      )}
                    </div>
                  )
                })}
              </div>
              {!correctionValid && <p className="modal-copy correction-validation">{t('correctionSelectionHint')}</p>}
              {commentField}
            </>}
            {errorAlert}
          </DialogContent>
          <DialogActions>
            {dialog === 'reject' && rejectConfirming
              ? <Button onClick={() => setRejectConfirming(false)} disabled={submitting}>{t('previous')}</Button>
              : <Button onClick={closeDialog} disabled={submitting}>{t('cancel')}</Button>}
            {dialog === 'validate' && <Button variant="contained" disabled={submitting} startIcon={submitting ? progress : <CheckCircleRounded />} onClick={submitDossierDecision}>{submitting ? t('submitting') : t('agentValidate')}</Button>}
            {dialog === 'reject' && !rejectConfirming && <Button variant="contained" color="error" disabled={!rejectReason.trim()} onClick={() => { setApiError(null); setRejectConfirming(true) }}>{t('rejectContinue')}</Button>}
            {dialog === 'reject' && rejectConfirming && <Button variant="contained" color="error" disabled={submitting || !rejectReason.trim()} startIcon={submitting ? progress : <CloseRounded />} onClick={submitDossierDecision}>{submitting ? t('submitting') : t('rejectConfirm')}</Button>}
            {dialog === 'correct' && <Button variant="contained" color="warning" disabled={submitting || !correctionValid} startIcon={submitting ? progress : <DescriptionRounded />} onClick={submitDossierDecision}>{submitting ? t('submitting') : t('send')}</Button>}
          </DialogActions>
        </Dialog>
      )
    }
    const isCorrection = dialog === 'correction'
    const isFinal = dialog === 'final'
    return (
      <Dialog open onClose={() => setDialog(null)} fullWidth maxWidth="sm">
        <DialogTitle className="modal-title">{isCorrection ? t('correctionTitle') : isFinal ? t('decisionTitle') : t('makeDecision')}<IconButton onClick={() => setDialog(null)}><CloseRounded /></IconButton></DialogTitle>
        <DialogContent>
          <p className="modal-copy">{isCorrection ? t('correctionHint') : isFinal ? t('decisionHint') : t('decisionHint')}</p>
          {isCorrection ? <>
            <label className="modal-field-label">{t('reason')}</label>
            <FormControl fullWidth size="small"><Select value={correctionReason} onChange={(event) => setCorrectionReason(event.target.value)}><MenuItem value="documents">{t('reasonDocuments')}</MenuItem><MenuItem value="details">{t('reasonDetails')}</MenuItem><MenuItem value="other">{t('reasonOther')}</MenuItem></Select></FormControl>
            <label className="modal-field-label">{t('note')}</label><TextField fullWidth multiline minRows={3} placeholder={t('notePlaceholder')} value={correctionNote} onChange={(event) => setCorrectionNote(event.target.value)} />
          </> : <>
            <label className="modal-field-label">{isFinal ? t('decisionTitle') : t('decision')}</label>
            <div className="choice-grid">
              <button className={`choice-card ${dialogChoice === 'valid' || dialogChoice === 'verified' ? 'selected' : ''}`} onClick={() => setDialogChoice(isFinal ? 'valid' : 'verified')}><CheckCircleRounded /><strong>{isFinal ? t('valid') : t('verified')}</strong></button>
              <button className={`choice-card ${dialogChoice === 'invalid' || dialogChoice === 'changes' ? 'selected' : ''}`} onClick={() => setDialogChoice(isFinal ? 'invalid' : 'changes')}><WarningAmberRounded /><strong>{isFinal ? t('invalid') : t('needsChanges')}</strong></button>
            </div>
          </>}
        </DialogContent>
        <DialogActions><Button onClick={() => setDialog(null)}>{t('close')}</Button><Button variant="contained" onClick={saveAction}>{isCorrection ? t('sendRequest') : t('confirmDecision')}</Button></DialogActions>
      </Dialog>
    )
  }

  const loginScreen = (
    <div className="login-shell">
      <div className="login-language-switch">{(['ar', 'fr', 'en'] as const).map((code) => <button key={code} className={language === code ? 'selected' : ''} onClick={() => setLanguage(code)}>{code.toUpperCase()}</button>)}</div>
      <div className="login-card">
        <BrandMark />
        <span className="login-republic">{language === 'ar' ? 'الجمهورية التونسية' : language === 'fr' ? 'République Tunisienne' : 'Republic of Tunisia'}</span>
        <h1>{t('loginTitle')}</h1>
        <p>{t('loginSubtitle')}</p>
        <div className="demo-login-alert"><ShieldRounded /><span>{t('loginNote')}</span></div>
        <TextField fullWidth label={t('username')} defaultValue="amira.k" size="small" />
        <TextField fullWidth label={t('password')} defaultValue="••••••••" type="password" size="small" />
        <Button fullWidth variant="contained" onClick={() => setAuthenticated(true)}>{t('signIn')} <ArrowForwardRounded /></Button>
        <small className="login-footnote">{t('ministry')} · 2026</small>
      </div>
      <div className="login-decoration"><span /><span /><span /><span /></div>
    </div>
  )

  if (!authenticated) {
    return (
      <CacheProvider value={rtl ? rtlCache : ltrCache}>
        <ThemeProvider theme={theme}><CssBaseline /><div className="app-root login-root" dir={rtl ? 'rtl' : 'ltr'}>{loginScreen}</div></ThemeProvider>
      </CacheProvider>
    )
  }

  return (
    <CacheProvider value={rtl ? rtlCache : ltrCache}>
      <ThemeProvider theme={theme}>
        <CssBaseline />
        <div className={`app-root ${rtl ? 'is-rtl' : ''}`} dir={rtl ? 'rtl' : 'ltr'}>
          {sidebar}
          <div className="main-column">
            {header}
            <main className="main-content">
              <div className="demo-ribbon"><ShieldRounded /> {t('demo')} <span>·</span> {t('scope')}</div>
              {page === 'dashboard' && dashboard}
              {page === 'companies' && companyList}
              {page === 'company-detail' && companyDetail}
              {page === 'operations' && operationList}
              {page === 'operation-detail' && operationDetail}
              <footer className="page-footer"><span>© 2026 {t('ministry')} · {t('platform')}</span><span><ShieldRounded /> {language === 'ar' ? 'منصة حكومية آمنة' : language === 'fr' ? 'Plateforme gouvernementale sécurisée' : 'Secure government platform'}</span></footer>
            </main>
          </div>
          {renderDialog()}
          <Snackbar open={Boolean(snackbar)} autoHideDuration={3600} onClose={() => setSnackbar('')} anchorOrigin={{ vertical: 'bottom', horizontal: rtl ? 'left' : 'right' }}>
            <Alert severity="success" variant="filled" onClose={() => setSnackbar('')}>{snackbar}</Alert>
          </Snackbar>
        </div>
      </ThemeProvider>
    </CacheProvider>
  )
}

function MetricCard({ label, value, suffix = '', change, icon, tone, footnote }: { label: string; value: string; suffix?: string; change: string; icon: ReactNode; tone: string; footnote: string }) {
  return (
    <div className="metric-card">
      <div className={`metric-icon ${tone}`}>{icon}</div>
      <div className="metric-topline"><span>{label}</span><IconButton size="small"><MoreHorizRounded /></IconButton></div>
      <div className="metric-value">{value}<small>{suffix}</small></div>
      <div className="metric-foot"><span className={`metric-change ${tone}`}>{tone === 'amber' ? <ArrowDownwardRounded /> : <ArrowOutwardRounded />}{change}</span><span>{footnote}</span></div>
      <span className={`metric-decoration ${tone}`} />
    </div>
  )
}

function PanelHeading({ title, caption, trailing }: { title: string; caption?: string; trailing?: ReactNode }) {
  return <div className="panel-heading"><div><h2>{title}</h2>{caption && <p>{caption}</p>}</div>{trailing && <div className="panel-trailing">{trailing}</div>}</div>
}

function ProgressCounter({ icon, label, value, progress, tone }: { icon: React.ReactNode; label: string; value: string; progress: number; tone: string }) {
  return <div className="progress-counter"><div className={`progress-icon ${tone}`}>{icon}</div><div className="progress-copy"><span>{label}</span><strong>{value}</strong><div className="progress-track"><span className={tone} style={{ width: `${progress}%` }} /></div></div></div>
}

function PageHeading({ kicker, title, subtitle, icon, trailing }: { kicker: string; title: string; subtitle: string; icon: ReactNode; trailing?: ReactNode }) {
  return <div className="page-heading simple-heading"><div className="heading-symbol">{icon}</div><div className="simple-heading-copy"><div className="eyebrow">{kicker}</div><Typography variant="h1">{title}</Typography><p>{subtitle}</p></div>{trailing && <div className="heading-trailing">{trailing}</div>}</div>
}

function DocumentRow({ name, size, status, language, compact = false }: { name: string; size: string; status: Status; language: Language; compact?: boolean }) {
  return <div className={`document-row ${compact ? 'compact' : ''}`}><span className="document-icon"><DescriptionRounded /></span><span className="document-copy"><strong>{name}</strong><small>{size}</small></span><StatusPill status={status} language={language} /><button className="download-document" aria-label={`Download ${name}`}><DownloadRounded /></button></div>
}

function LocationCard({ title, governorate, address, postal, manager, labels }: { title: string; governorate: string; address: string; postal: string; manager: string; labels: { address: string; postalCode: string; manager: string; phone: string } }) {
  return <div className="location-card"><div className="location-title"><span className="location-icon"><StorefrontRounded /></span><strong>{title}</strong><span className="location-place">{governorate}</span></div><div className="location-grid"><FieldValue label={labels.address} value={address} /><FieldValue label={labels.postalCode} value={postal} /><FieldValue label={labels.manager} value={manager} /><FieldValue label={labels.phone} value="+216 71 XXX XXX" /></div></div>
}

function EmptyState({ text }: { text: string }) {
  return <div className="empty-state"><SearchRounded /><p>{text}</p></div>
}

export default App
