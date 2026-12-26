import { useState, type ReactNode } from 'react'
import { Alert, Button, CircularProgress, Divider, LinearProgress } from '@mui/material'
import {
  ArrowBackRounded,
  AssignmentTurnedInRounded,
  BusinessRounded,
  CheckCircleRounded,
  ChevronRightRounded,
  CloseRounded,
  DescriptionRounded,
  GroupsRounded,
  HelpOutlineRounded,
  PersonOutlineRounded,
  RefreshRounded,
  SearchOffRounded,
  ShieldRounded,
  StorefrontRounded,
  WarehouseRounded,
  WarningAmberRounded,
} from '@mui/icons-material'
import { StatusPill } from '../components/StatusPill'
import { FieldValue } from '../components/FieldValue'
import { PanelHeading } from '../components/PanelHeading'
import { PageHeading } from '../components/PageHeading'
import { DocumentRow } from '../components/DocumentRow'
import { LocationCard } from '../components/LocationCard'
import { EmptyState } from '../components/EmptyState'
import { DossierDecisionDialog, type DossierDecision } from '../components/dialogs/DossierDecisionDialog'
import { useDossier } from '../hooks/useDossier'
import { describeApiError } from '../api/apiErrorMessage'
import type { ApiError } from '../api/agentDossiers'
import { useI18n } from '../i18nContext'
import type { MessageKey } from '../i18n'
import type { CompanyTab, DossierStepView, DossierSteps, DossierView, Status } from '../types'

const lockedDossierStatuses: Status[] = ['verified', 'rejected', 'changes']

const stepOrder: { key: keyof DossierSteps; label: MessageKey }[] = [
  { key: 'general', label: 'stepGeneral' },
  { key: 'legal', label: 'stepLegal' },
  { key: 'sales', label: 'stepSales' },
  { key: 'storage', label: 'stepStorage' },
  { key: 'delegates', label: 'stepDelegates' },
]

type CompanyDetailPageProps = {
  uuid: string
  onBack: () => void
  notify: (message: string) => void
}

/** Mount with `key={uuid}`: the dossier is loaded from GET /api/agent/{uuid}/dossier. */
export function CompanyDetailPage({ uuid, onBack, notify }: CompanyDetailPageProps) {
  const { t } = useI18n()
  const { state, reload, setStatus } = useDossier(uuid)
  const companyName = state.kind === 'ready' ? state.dossier.companyName : null

  return (
    <>
      <div className="detail-back-row">
        <button className="back-link" onClick={onBack}><ArrowBackRounded /> {t('back')}</button>
        <span className="detail-context">{t('companies')} <ChevronRightRounded /> {companyName ?? <span className="mono">{uuid}</span>}</span>
      </div>
      {state.kind === 'loading' && (
        <section className="panel dossier-state" role="status" aria-live="polite">
          <CircularProgress size={28} />
          <p>{t('dossierLoading')}</p>
        </section>
      )}
      {state.kind === 'error' && (state.error.status === 404
        ? (
          <section className="panel dossier-state">
            <EmptyState icon={<SearchOffRounded />} title={t('dossierNotFoundTitle')} text={t('dossierNotFoundText').replace('{uuid}', uuid)} />
            <Button variant="outlined" startIcon={<ArrowBackRounded />} onClick={onBack}>{t('back')}</Button>
          </section>
        )
        : (
          <section className="panel dossier-state">
            <Alert severity="error" className="dossier-load-error" action={<Button color="inherit" size="small" startIcon={<RefreshRounded />} onClick={reload}>{t('retry')}</Button>}>
              <strong>{t('dossierLoadError')}</strong> {describeApiError(state.error, t)}
              <ServerDetail error={state.error} />
            </Alert>
          </section>
        ))}
      {state.kind === 'ready' && (
        <DossierDetail
          dossier={state.dossier}
          refreshing={state.refreshing}
          refreshError={state.refreshError}
          onReload={reload}
          onDecided={(status, message) => {
            setStatus(status)
            notify(message)
            reload()
          }}
        />
      )}
    </>
  )
}

function ServerDetail({ error }: { error: ApiError }) {
  const { t } = useI18n()
  return error.message ? <small className="dossier-api-detail">{t('serverMessage')}: {error.message}</small> : null
}

const orDash = (value: string | null | undefined) => value ?? '—'

type DossierDetailProps = {
  dossier: DossierView
  refreshing: boolean
  refreshError: ApiError | null
  onReload: () => void
  onDecided: (status: Status, message: string) => void
}

function DossierDetail({ dossier, refreshing, refreshError, onReload, onDecided }: DossierDetailProps) {
  const { language, t } = useI18n()
  const [companyTab, setCompanyTab] = useState<CompanyTab>('general')
  const [decisionDialog, setDecisionDialog] = useState<DossierDecision | null>(null)
  const dossierLocked = dossier.status !== null && lockedDossierStatuses.includes(dossier.status)
  const { general, legal, sales, storage, delegates } = dossier.steps
  const yesNo = (value: boolean | null) => value === null ? '—' : value ? t('yes') : t('no')

  const formatDate = (value: string | null) => {
    if (!value) return '—'
    const date = new Date(value)
    return Number.isNaN(date.getTime()) ? value : new Intl.DateTimeFormat(language, { dateStyle: 'medium' }).format(date)
  }

  const foreignShare = legal.data.foreignParticipation && legal.data.foreignShare !== null
    ? `${t('yes')} · ${new Intl.NumberFormat(language, { maximumFractionDigits: 2 }).format(legal.data.foreignShare)} %`
    : yesNo(legal.data.foreignParticipation)

  return (
    <>
      <PageHeading
        kicker={`${t('rne')} · ${orDash(dossier.rne)}`}
        title={dossier.companyName ?? dossier.uuid}
        subtitle={t('companySubtitle')}
        icon={<BusinessRounded />}
        trailing={<StatusPill status={dossier.status} />}
      />
      {refreshing && <LinearProgress className="dossier-refresh-progress" aria-label={t('refreshing')} />}
      {refreshError && (
        <Alert severity="warning" className="dossier-refresh-error" action={<Button color="inherit" size="small" startIcon={<RefreshRounded />} onClick={onReload}>{t('retry')}</Button>}>
          {t('refreshFailed')} {describeApiError(refreshError, t)}
        </Alert>
      )}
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
            <StepPanel title={t('stepGeneral')} caption={t('registry')} step={general} trailing={general.data.rneVerified === null ? null : general.data.rneVerified
              ? <span className="sync-label"><CheckCircleRounded /> {t('rneVerified')}</span>
              : <span className="sync-label warning"><WarningAmberRounded /> {t('rneNotVerified')}</span>}>
              <div className="fields-grid">
                <FieldValue label={t('rne')} value={orDash(general.data.rne ?? dossier.rne)} />
                <FieldValue label={t('legalName')} value={orDash(general.data.legalName ?? dossier.companyName)} />
                <FieldValue label={t('legalForm')} value={orDash(general.data.legalForm)} />
                <FieldValue label={t('rneStatus')} value={orDash(general.data.rneStatus)} />
                <FieldValue label={t('headOffice')} value={orDash(general.data.headOffice)} />
                <FieldValue label={t('email')} value={orDash(general.data.email)} />
                <FieldValue label={t('phone')} value={orDash(general.data.phone)} />
                <FieldValue label={t('website')} value={orDash(general.data.website)} />
              </div>
            </StepPanel>
          )}
          {companyTab === 'legal' && (
            <StepPanel title={t('stepLegal')} caption={t('stepLegalDesc')} step={legal}>
              <div className="fields-grid">
                <FieldValue label={t('foreignShare')} value={foreignShare} />
                <FieldValue label={t('productTypes')} value={legal.data.productTypes.length ? legal.data.productTypes.join(', ') : '—'} />
                <FieldValue label={t('manager')} value={orDash(legal.data.manager?.name)} />
                <FieldValue label={t('nationality')} value={orDash(legal.data.manager?.nationality)} />
                <FieldValue label={t('position')} value={orDash(legal.data.manager?.role)} />
              </div>
              <PanelHeading title={t('companyDocuments')} />
              <DocumentRow label={t('articles')} document={legal.data.articles} />
              <DocumentRow label={t('traderCard')} document={legal.data.traderCard} />
              {(legal.data.centralBankCertificate || legal.data.foreignParticipation !== false) && <DocumentRow label={t('centralBankCertificate')} document={legal.data.centralBankCertificate} />}
            </StepPanel>
          )}
          {companyTab === 'sales' && (
            <StepPanel title={t('stepSales')} caption={t('stepSalesDesc')} step={sales} trailing={<span className="document-counter">{sales.data.length}</span>}>
              {sales.data.length
                ? sales.data.map((location, index) => <LocationCard key={index} title={`${t('sales')} ${index + 1}`} location={location} />)
                : <EmptyState icon={<StorefrontRounded />} text={t('noSalesPoints')} />}
            </StepPanel>
          )}
          {companyTab === 'storage' && (
            <StepPanel title={t('stepStorage')} caption={t('stepStorageDesc')} step={storage} trailing={<span className="document-counter">{storage.data.length}</span>}>
              {storage.data.length
                ? storage.data.map((warehouse, index) => (
                  <LocationCard key={index} title={`${t('store')} ${index + 1}`} location={warehouse} icon={<WarehouseRounded />}>
                    <div className="location-grid location-extra">
                      <FieldValue label={t('warehouseType')} value={warehouse.rented === null ? '—' : warehouse.rented ? t('rented') : t('owned')} />
                    </div>
                    {(warehouse.rented || warehouse.leaseContract) && <DocumentRow label={t('contract')} document={warehouse.leaseContract} />}
                  </LocationCard>
                ))
                : <EmptyState icon={<WarehouseRounded />} text={t('noStorage')} />}
            </StepPanel>
          )}
          {companyTab === 'delegates' && (
            <StepPanel title={t('stepDelegates')} caption={t('stepDelegatesDesc')} step={delegates} trailing={<span className="document-counter">{delegates.data.length}</span>}>
              {delegates.data.length
                ? (
                  <div className="table-scroll"><table className="data-table">
                    <thead><tr><th>{t('fullName')}</th><th>{t('email')}</th><th>{t('phone')}</th><th>{t('position')}</th><th>{t('documentStatus')}</th></tr></thead>
                    <tbody>{delegates.data.map((delegate, index) => (
                      <tr key={index}><td><strong className="table-primary">{orDash(delegate.name)}</strong></td><td>{orDash(delegate.email)}</td><td>{orDash(delegate.phone)}</td><td>{orDash(delegate.role)}</td><td>{orDash(delegate.status)}</td></tr>
                    ))}</tbody>
                  </table></div>
                )
                : <EmptyState icon={<GroupsRounded />} text={t('noDelegates')} />}
            </StepPanel>
          )}
          {companyTab === 'decision' && (
            <div className="panel detail-panel decision-panel">
              <PanelHeading title={t('decisionTitle')} caption={t('ministry')} trailing={<StatusPill status={dossier.status} />} />
              <div className="decision-summary"><span className="decision-icon"><ShieldRounded /></span><div><strong>{dossier.companyName ?? dossier.uuid}</strong><p>{t('decisionHint')}</p></div></div>
              <div className="dossier-steps-summary">
                <strong>{t('stepsSummary')}</strong>
                <ol>
                  {stepOrder.map(({ key, label }) => {
                    const step = dossier.steps[key]
                    return (
                      <li key={key}>
                        <span className="step-summary-name">{t(label)}</span>
                        {step.present ? <StatusPill status={step.status} /> : <small className="step-summary-missing">{t('stepMissing')}</small>}
                        {step.motif && <small className="step-summary-motif">{t('stepMotif')}: {step.motif}</small>}
                      </li>
                    )
                  })}
                </ol>
              </div>
              {dossierLocked && <Alert severity={dossier.status === 'changes' ? 'warning' : 'info'} className="decision-locked">{dossier.status === 'changes' ? t('decisionLockedChanges') : t('decisionLockedFinal')}</Alert>}
              <div className="decision-actions">
                <Button variant="contained" disabled={dossierLocked} onClick={() => setDecisionDialog('validate')} startIcon={<CheckCircleRounded />}>{t('agentValidate')}</Button>
                <Button variant="outlined" color="warning" disabled={dossierLocked} onClick={() => setDecisionDialog('correct')} startIcon={<DescriptionRounded />}>{t('agentCorrect')}</Button>
                <Button variant="text" color="error" disabled={dossierLocked} onClick={() => setDecisionDialog('reject')} startIcon={<CloseRounded />}>{t('agentReject')}</Button>
              </div>
            </div>
          )}
        </div>
        <aside className="detail-aside">
          <div className="panel aside-panel">
            <div className="aside-section-title"><span className="aside-title-icon"><ShieldRounded /></span><div><small>{t('institution')}</small><strong>{t('ministry')}</strong></div></div>
            <Divider />
            <div className="aside-info-row"><span>{t('companyState')}</span><StatusPill status={dossier.status} /></div>
            <div className="aside-info-row"><span>{t('submitted')}</span><strong>{formatDate(dossier.submittedAt)}</strong></div>
            <div className="aside-info-row aside-uuid"><span>{t('dossierUuid')}</span><strong className="mono">{dossier.uuid}</strong></div>
            <div className="aside-note"><HelpOutlineRounded /><span>{t('decisionHint')}</span></div>
          </div>
        </aside>
      </div>
      {decisionDialog && (
        <DossierDecisionDialog
          kind={decisionDialog}
          dossier={dossier}
          onClose={() => setDecisionDialog(null)}
          onDecided={(status, message) => {
            setDecisionDialog(null)
            onDecided(status, message)
          }}
        />
      )}
    </>
  )
}

function StepPanel<Data>({ title, caption, step, trailing, children }: { title: string; caption: string; step: DossierStepView<Data>; trailing?: ReactNode; children: ReactNode }) {
  const { t } = useI18n()
  return (
    <div className="panel detail-panel">
      <PanelHeading title={title} caption={caption} trailing={trailing} />
      {step.present
        ? (
          <div className="step-status-row">
            <span>{t('stepStatus')}</span>
            <StatusPill status={step.status} />
            {step.motif && <Alert severity="warning" className="step-motif"><strong>{t('stepMotif')}:</strong> {step.motif}</Alert>}
          </div>
        )
        : <Alert severity="info" className="step-motif">{t('stepMissing')}</Alert>}
      {children}
    </div>
  )
}
