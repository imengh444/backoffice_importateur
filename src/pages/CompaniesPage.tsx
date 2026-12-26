import { Button, Chip, FormControl, IconButton, InputAdornment, MenuItem, Select, TextField } from '@mui/material'
import {
  ArrowForwardRounded,
  BusinessRounded,
  ChevronLeftRounded,
  ChevronRightRounded,
  SearchRounded,
} from '@mui/icons-material'
import { StatusPill } from '../components/StatusPill'
import { PageHeading } from '../components/PageHeading'
import { EmptyState } from '../components/EmptyState'
import { useI18n } from '../i18nContext'
import { statusLabels } from '../i18n'
import { institutionNames } from '../data/sampleData'
import type { CompanyRecord } from '../types'

type CompaniesPageProps = {
  companies: CompanyRecord[]
  companySearch: string
  setCompanySearch: (value: string) => void
  decisionFilter: string
  setDecisionFilter: (value: string) => void
  onOpenCompany: (id: string) => void
}

export function CompaniesPage({ companies, companySearch, setCompanySearch, decisionFilter, setDecisionFilter, onOpenCompany }: CompaniesPageProps) {
  const { language, t } = useI18n()
  const filteredCompanies = companies.filter((company) => {
    const query = companySearch.trim().toLowerCase()
    const searchMatches = `${company.name} ${company.rne}`.toLowerCase().includes(query)
    const statusMatches = decisionFilter === 'all' || company.status === decisionFilter
    return searchMatches && statusMatches
  })
  return (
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
              <tr key={company.id} onClick={() => onOpenCompany(company.id)}>
                <td><div className="company-cell"><span className="table-icon"><BusinessRounded /></span><span><strong className="table-primary">{company.name}</strong><small>{t('rne')} · {company.rne}</small></span></div></td>
                <td className="date-cell">{company.submitted}</td>
                <td><div className="institution-tags"><Chip size="small" label={institutionNames[language][0]} /><span>+2</span></div></td>
                <td><StatusPill status={company.status} /></td>
                <td><Button size="small" variant="text" endIcon={<ArrowForwardRounded />} onClick={(event) => { event.stopPropagation(); onOpenCompany(company.id) }}>{t('review')}</Button></td>
              </tr>
            ))}</tbody>
          </table>
          {filteredCompanies.length === 0 && <EmptyState text={t('noResults')} />}
        </div>
        <div className="pagination-row"><span>{filteredCompanies.length} {t('found')}</span><div><IconButton size="small" disabled><ChevronLeftRounded /></IconButton><button className="page-number current-page">1</button><button className="page-number">2</button><button className="page-number">3</button><IconButton size="small"><ChevronRightRounded /></IconButton></div></div>
      </section>
    </>
  )
}
