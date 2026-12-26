import { Button, FormControl, IconButton, InputAdornment, MenuItem, Select, TextField } from '@mui/material'
import {
  ArrowForwardRounded,
  ChevronLeftRounded,
  ChevronRightRounded,
  CloseRounded,
  Inventory2Rounded,
  SearchRounded,
  ShieldRounded,
} from '@mui/icons-material'
import { StatusPill } from '../components/StatusPill'
import { PageHeading } from '../components/PageHeading'
import { EmptyState } from '../components/EmptyState'
import { useI18n } from '../i18nContext'
import { statusLabels } from '../i18n'
import type { OperationRecord } from '../types'

type OperationsPageProps = {
  operations: OperationRecord[]
  operationSearch: string
  setOperationSearch: (value: string) => void
  decisionFilter: string
  setDecisionFilter: (value: string) => void
  onOpenOperation: (id: string) => void
}

export function OperationsPage({ operations, operationSearch, setOperationSearch, decisionFilter, setDecisionFilter, onOpenOperation }: OperationsPageProps) {
  const { language, t } = useI18n()
  const filteredOperations = operations.filter((operation) => {
    const query = operationSearch.trim().toLowerCase()
    const searchMatches = `${operation.id} ${operation.importer} ${operation.supplier}`.toLowerCase().includes(query)
    const statusMatches = decisionFilter === 'all' || operation.status === decisionFilter
    return searchMatches && statusMatches
  })
  return (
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
              <tr key={operation.id} onClick={() => onOpenOperation(operation.id)}>
                <td><span className="ref-link">{operation.id}</span><small className="cell-subline">{operation.submitted}</small></td>
                <td><strong className="table-primary">{operation.importer}</strong><small className="cell-subline">RNE 1234567A</small></td>
                <td>{operation.supplier}</td>
                <td><span className="product-count">{operation.products}</span></td>
                <td><div className="institution-stack"><span><i className="inst-dot trade-dot" />{t('ministry')}<StatusPill status={operation.status} /></span><span><i className="inst-dot insspa-dot" />INSSPA <StatusPill status="verified" /></span></div></td>
                <td><StatusPill status={operation.status} /></td>
                <td><Button size="small" variant="text" endIcon={<ArrowForwardRounded />} onClick={(event) => { event.stopPropagation(); onOpenOperation(operation.id) }}>{operation.assigned ? t('review') : t('takeCharge')}</Button></td>
              </tr>
            ))}</tbody>
          </table>
          {filteredOperations.length === 0 && <EmptyState text={t('noResults')} />}
        </div>
        <div className="pagination-row"><span>{filteredOperations.length} {t('found')}</span><div><IconButton size="small" disabled><ChevronLeftRounded /></IconButton><button className="page-number current-page">1</button><button className="page-number">2</button><button className="page-number">3</button><IconButton size="small"><ChevronRightRounded /></IconButton></div></div>
      </section>
    </>
  )
}
