import { useState } from 'react'
import {
  Alert,
  Button,
  Checkbox,
  CircularProgress,
  FormControl,
  InputAdornment,
  InputLabel,
  LinearProgress,
  ListItemText,
  MenuItem,
  OutlinedInput,
  Select,
  TablePagination,
  TableSortLabel,
  TextField,
  Tooltip,
} from '@mui/material'
import { ArrowForwardRounded, BusinessRounded, FilterAltOffRounded, FolderOpenRounded, InfoOutlined, KeyRounded, RefreshRounded } from '@mui/icons-material'
import { PageHeading } from '../components/PageHeading'
import { EmptyState } from '../components/EmptyState'
import { StatusPill } from '../components/StatusPill'
import { useI18n } from '../i18nContext'
import { statusLabels } from '../i18n'
import { DOSSIER_STATUS_FILTERS, dossierStatusOf } from '../api/dossierMapper'
import { describeApiError } from '../api/apiErrorMessage'
import type { DossierListQuery } from '../api/agentDossiers'
import { PAGE_SIZE_OPTIONS, listQuerySearch, parseListQuery, useDossierList } from '../hooks/useDossierList'
import { formatDateTime } from '../format'

type CompaniesPageProps = {
  /** URL query string of the list (`?statut=…&page=…`), the single source of truth for its filters. */
  search: string | undefined
  onSearchChange: (search: string) => void
  onOpenDossier: (uuid: string) => void
}

const paginationLabels = { first: 'pageFirst', previous: 'pagePrevious', next: 'pageNext', last: 'pageLast' } as const

export function CompaniesPage({ search, onSearchChange, onOpenDossier }: CompaniesPageProps) {
  const { language, t } = useI18n()
  const query = parseListQuery(search)
  const canonicalSearch = listQuerySearch(query)
  const { state, reload } = useDossierList(canonicalSearch)
  const [uuid, setUuid] = useState('')
  const trimmedUuid = uuid.trim()
  const statusOptions = [...DOSSIER_STATUS_FILTERS, ...query.statuts.filter((code) => !(DOSSIER_STATUS_FILTERS as readonly string[]).includes(code))]

  const update = (changes: Partial<DossierListQuery>) => onSearchChange(listQuerySearch({ ...query, ...changes }))
  const statusText = (code: string) => {
    const status = dossierStatusOf(code)
    return status ? statusLabels[language][status] : code
  }
  const format = (template: string, values: Record<string, string | number>) =>
    Object.entries(values).reduce((text, [name, value]) => text.replace(`{${name}}`, typeof value === 'number' ? new Intl.NumberFormat(language).format(value) : value), template)

  const data = state.kind === 'ready' ? state.data : null
  const rows = data?.items ?? []

  return (
    <>
      <PageHeading
        kicker={t('ministry')}
        title={t('companies')}
        subtitle={t('companySubtitle')}
        icon={<BusinessRounded />}
        trailing={data ? <span className="document-counter list-total">{format(t('dossiersTotal'), { count: data.totalElements })}</span> : undefined}
      />
      <section className="panel list-panel">
        <form
          className="filter-toolbar dossier-uuid-form"
          onSubmit={(event) => {
            event.preventDefault()
            if (trimmedUuid) onOpenDossier(trimmedUuid)
          }}
        >
          <TextField
            size="small"
            label={t('dossierUuidLabel')}
            placeholder={t('dossierUuidPlaceholder')}
            helperText={t('dossierUuidHint')}
            value={uuid}
            onChange={(event) => setUuid(event.target.value)}
            slotProps={{
              input: { startAdornment: <InputAdornment position="start"><KeyRounded /></InputAdornment> },
              htmlInput: { spellCheck: false, autoComplete: 'off', dir: 'ltr' },
            }}
          />
          <Button type="submit" variant="contained" disabled={!trimmedUuid} endIcon={<ArrowForwardRounded className="flip-rtl" />}>{t('openDossier')}</Button>
        </form>
        <div className="filter-toolbar status-filter-toolbar">
          <FormControl size="small" className="status-filter">
            <InputLabel id="status-filter-label" shrink>{t('statusFilterLabel')}</InputLabel>
            <Select
              labelId="status-filter-label"
              multiple
              displayEmpty
              value={query.statuts}
              input={<OutlinedInput notched label={t('statusFilterLabel')} />}
              onChange={(event) => {
                const value = event.target.value
                update({ statuts: typeof value === 'string' ? value.split(',').filter(Boolean) : value, page: 0 })
              }}
              renderValue={(selected) => selected.length ? selected.map(statusText).join(', ') : t('allStatuses')}
            >
              {statusOptions.map((code) => (
                <MenuItem key={code} value={code} dense>
                  <Checkbox size="small" checked={query.statuts.includes(code)} />
                  <ListItemText primary={statusText(code)} secondary={code} slotProps={{ secondary: { className: 'mono' } }} />
                </MenuItem>
              ))}
            </Select>
          </FormControl>
          {query.statuts.length > 0 && <Button variant="text" startIcon={<FilterAltOffRounded />} onClick={() => update({ statuts: [], page: 0 })}>{t('clearFilter')} · {t('allStatuses')}</Button>}
          <span className="api-filters-note"><InfoOutlined /> {t('apiFiltersNote')}</span>
        </div>
        {state.kind === 'ready' && state.refreshing && <LinearProgress className="list-progress" aria-label={t('listLoading')} />}
        {state.kind === 'loading' && (
          <div className="dossier-state list-state" role="status" aria-live="polite"><CircularProgress size={26} /><p>{t('listLoading')}</p></div>
        )}
        {state.kind === 'error' && (
          <div className="list-state">
            <Alert severity="error" action={<Button color="inherit" size="small" startIcon={<RefreshRounded />} onClick={reload}>{t('retry')}</Button>}>
              <strong>{t('listErrorTitle')}</strong> · {describeApiError(state.error, t)}
              {state.error.message && <small className="dossier-api-detail">{t('serverMessage')}: {state.error.message}</small>}
            </Alert>
          </div>
        )}
        {data && (
          <>
            <div className="table-scroll">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>{t('legalName')}</th>
                    <th>{t('taxId')}</th>
                    <th>{t('submissionNumber')}</th>
                    <th aria-sort={query.direction === 'asc' ? 'ascending' : 'descending'}>
                      <TableSortLabel
                        active
                        direction={query.direction}
                        title={query.direction === 'asc' ? t('sortOldestFirst') : t('sortNewestFirst')}
                        onClick={() => update({ direction: query.direction === 'asc' ? 'desc' : 'asc', page: 0 })}
                      >
                        {t('submitted')}
                      </TableSortLabel>
                    </th>
                    <th>{t('dossierStatus')}</th>
                    <th>{t('action')}</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((row, index) => {
                    const dossierUuid = row.uuid
                    const open = dossierUuid ? () => onOpenDossier(dossierUuid) : undefined
                    return (
                      <tr key={row.uuid ?? `${row.companyUuid ?? ''}-${row.submissionNumber ?? index}`} className={open ? 'clickable-row' : undefined} onClick={open}>
                        <td><strong className="table-primary">{row.companyName ?? '—'}</strong></td>
                        <td><bdi className="mono">{row.taxId ?? '—'}</bdi></td>
                        <td>{row.submissionNumber ?? '—'}</td>
                        <td>{formatDateTime(row.submittedAt, language)}</td>
                        <td><StatusPill status={row.status.status} code={row.status.code} /></td>
                        <td>
                          <Tooltip title={open ? '' : t('dossierNeverOpened')}>
                            <span className="open-action-wrap">
                              <Button
                                variant="text"
                                disabled={!open}
                                aria-label={open ? undefined : `${t('openDossier')} · ${t('dossierNeverOpened')}`}
                                endIcon={<ArrowForwardRounded className="flip-rtl" />}
                                onClick={(event) => {
                                  event.stopPropagation()
                                  open?.()
                                }}
                              >
                                {t('openDossier')}
                              </Button>
                            </span>
                          </Tooltip>
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
              {rows.length === 0 && (data.totalElements > 0 && query.page > 0
                ? (
                  <div className="list-state">
                    <EmptyState text={t('pageOutOfRange')} icon={<FolderOpenRounded />} />
                    <Button variant="outlined" onClick={() => update({ page: 0 })}>{t('firstPage')}</Button>
                  </div>
                )
                : <EmptyState title={t('emptyDossiers')} text={query.statuts.length ? t('emptyFilteredDossiers') : t('emptyDossiersText')} icon={<FolderOpenRounded />} />)}
            </div>
            <TablePagination
              component="div"
              className="list-pagination"
              count={data.totalElements}
              page={data.totalElements === 0 ? 0 : query.page}
              rowsPerPage={query.size}
              rowsPerPageOptions={PAGE_SIZE_OPTIONS}
              onPageChange={(_, page) => update({ page })}
              onRowsPerPageChange={(event) => update({ size: Number(event.target.value), page: 0 })}
              labelRowsPerPage={t('rowsPerPage')}
              labelDisplayedRows={({ from, to, count }) => format(t('displayedRows'), { from, to, count })}
              getItemAriaLabel={(type) => t(paginationLabels[type])}
              showFirstButton
              showLastButton
            />
          </>
        )}
      </section>
    </>
  )
}
