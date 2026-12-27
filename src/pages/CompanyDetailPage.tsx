import { useState, type ReactElement, type ReactNode } from 'react'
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
  VerifiedUserRounded,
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
import { statusLabels } from '../i18n'
import { dossierTabMessages } from '../dossierSteps'
import { DOSSIER_TABS } from '../api/dossierMapper'
import { formatDate, formatDateTime } from '../format'
import type { CodedStatus, CompanyTab, DossierStepView, DossierTab, DossierView, Status } from '../types'

const lockedDossierStatuses: Status[] = ['verified', 'rejected', 'changes']

const tabIcons: Record<DossierTab, ReactElement> = {
  general: <PersonOutlineRounded />,
  legal: <DescriptionRounded />,
  sales: <StorefrontRounded />,
  storage: <WarehouseRounded />,
  delegates: <GroupsRounded />,
}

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

const orDash = (value: string | number | null | undefined) => value === null || value === undefined || value === '' ? '—' : String(value)

const yesValues = ['OUI', 'YES', 'TRUE', '1', 'نعم']
const noValues = ['NON', 'NO', 'FALSE', '0', 'لا']
/** participationEtrangere / participationSuperieure50 are Strings: yes/no values are translated, anything else is shown as is. */
const parseYesNo = (value: string | null) => {
  const normalized = value?.trim().toUpperCase()
  if (!normalized) return null
  if (yesValues.includes(normalized)) return true
  if (noValues.includes(normalized)) return false
  return undefined
}

function useDossierLabels() {
  const { language, t } = useI18n()
  return {
    statusText: (coded: CodedStatus) => coded.status ? statusLabels[language][coded.status] : coded.code ?? '—',
    stepName: (step: DossierStepView) => step.label ?? (step.tab ? t(dossierTabMessages[step.tab].step) : step.code),
    yesNo: (value: string | null) => {
      const parsed = parseYesNo(value)
      return parsed === null ? '—' : parsed === undefined ? value ?? '—' : parsed ? t('yes') : t('no')
    },
  }
}

type DossierDetailProps = {
  dossier: DossierView
  refreshing: boolean
  refreshError: ApiError | null
  onReload: () => void
  onDecided: (status: Status, message: string) => void
}

function DossierDetail({ dossier, refreshing, refreshError, onReload, onDecided }: DossierDetailProps) {
  const { language, t } = useI18n()
  const { statusText, stepName, yesNo } = useDossierLabels()
  const [companyTab, setCompanyTab] = useState<CompanyTab>('general')
  const [decisionDialog, setDecisionDialog] = useState<DossierDecision | null>(null)
  const dossierLocked = dossier.status.status !== null && lockedDossierStatuses.includes(dossier.status.status)
  const { general, legal } = dossier
  const stepFor = (tab: DossierTab) => dossier.steps.find((step) => step.tab === tab)
  const panelFor = (tab: DossierTab) => ({
    title: t(dossierTabMessages[tab].step),
    caption: t(dossierTabMessages[tab].description),
    step: stepFor(tab),
    hasSteps: dossier.steps.length > 0,
  })
  const cnssEmpty = Object.values(general.cnss).every((value) => value === null)
  const showCentralBank = legal.centralBankAuthorization !== null || parseYesNo(legal.foreignParticipation) !== false

  return (
    <>
      <PageHeading
        kicker={`${t('taxId')} · ${orDash(dossier.taxId)}`}
        title={dossier.companyName ?? dossier.uuid}
        subtitle={t('companySubtitle')}
        icon={<BusinessRounded />}
        trailing={<StatusPill status={dossier.status.status} code={dossier.status.code} />}
      />
      {refreshing && <LinearProgress className="dossier-refresh-progress" aria-label={t('refreshing')} />}
      {refreshError && (
        <Alert severity="warning" className="dossier-refresh-error" action={<Button color="inherit" size="small" startIcon={<RefreshRounded />} onClick={onReload}>{t('retry')}</Button>}>
          {t('refreshFailed')} {describeApiError(refreshError, t)}
        </Alert>
      )}
      <div className="detail-tabs">
        {DOSSIER_TABS.map((tab) => {
          const step = stepFor(tab)
          return (
            <button key={tab} className={companyTab === tab ? 'selected' : ''} onClick={() => setCompanyTab(tab)}>
              {tabIcons[tab]}{t(dossierTabMessages[tab].tab)}
              {step && <span className={`tab-badge status-${step.status.status ?? 'unknown'}`} title={`${t('stepStatus')} : ${statusText(step.status)}`} aria-label={statusText(step.status)} />}
            </button>
          )
        })}
        <button className={companyTab === 'decision' ? 'selected' : ''} onClick={() => setCompanyTab('decision')}><AssignmentTurnedInRounded />{t('myDecision')}</button>
      </div>
      <div className="detail-layout">
        <div className="detail-main">
          {companyTab === 'general' && (
            <StepPanel {...panelFor('general')}>
              <PanelHeading title={t('identityBlock')} />
              <div className="fields-grid">
                <FieldValue label={t('legalName')} value={orDash(general.legalName)} />
                <FieldValue label={t('tradeName')} value={orDash(general.tradeName)} />
                <FieldValue label={t('taxId')} value={orDash(general.taxId)} />
                <FieldValue label={t('registryNumber')} value={orDash(general.registryNumber)} />
                <FieldValue label={t('companyUuid')} value={orDash(general.companyUuid)} mono />
              </div>
              <PanelHeading title={t('rneBlock')} caption={t('registry')} trailing={general.rne.syncedAt
                ? <span className="sync-label"><CheckCircleRounded /> {t('rneSyncedOn').replace('{date}', formatDate(general.rne.syncedAt, language))}</span>
                : <span className="sync-label warning"><WarningAmberRounded /> {t('neverVerified')}</span>} />
              <div className="fields-grid">
                <FieldValue label={t('lastSync')} value={general.rne.syncedAt ? formatDateTime(general.rne.syncedAt, language) : t('neverVerified')} />
                <FieldValue label={t('legalForm')} value={orDash(general.rne.legalForm)} />
                <FieldValue label={t('rneStatus')} value={orDash(general.rne.rneStatus)} />
                <FieldValue label={t('director')} value={orDash(general.rne.director)} />
                <FieldValue label={t('headOfficeFr')} value={orDash(general.rne.headOfficeFr)} dir="ltr" />
                <FieldValue label={t('headOfficeAr')} value={orDash(general.rne.headOfficeAr)} dir="rtl" />
              </div>
              <PanelHeading title={t('cnssBlock')} caption={cnssEmpty ? t('cnssNotStored') : undefined} trailing={general.cnss.syncedAt
                ? <span className="sync-label"><CheckCircleRounded /> {formatDate(general.cnss.syncedAt, language)}</span>
                : <span className="sync-label neutral">{t('notSynced')}</span>} />
              <div className="fields-grid">
                <FieldValue label={t('lastSync')} value={formatDateTime(general.cnss.syncedAt, language)} />
                <FieldValue label={t('affiliationNumber')} value={orDash(general.cnss.affiliationNumber)} />
                <FieldValue label={t('affiliationStatus')} value={orDash(general.cnss.affiliationStatus)} />
                <FieldValue label={t('declaredHeadcount')} value={general.cnss.declaredHeadcount === null ? '—' : new Intl.NumberFormat(language).format(general.cnss.declaredHeadcount)} />
              </div>
              <PanelHeading title={t('contactBlock')} />
              <div className="fields-grid">
                <FieldValue label={t('contactEmail')} value={orDash(general.contact.email)} dir="ltr" />
                <FieldValue label={t('phone')} value={orDash(general.contact.phone)} dir="ltr" />
                <FieldValue label={t('website')} value={orDash(general.contact.website)} dir="ltr" />
                <FieldValue label={t('salesAddress')} value={orDash(general.contact.address)} />
                <FieldValue label={t('city')} value={orDash(general.contact.city)} />
                <FieldValue label={t('postalCode')} value={orDash(general.contact.postalCode)} />
              </div>
            </StepPanel>
          )}
          {companyTab === 'legal' && (
            <StepPanel {...panelFor('legal')}>
              <div className="fields-grid">
                <FieldValue label={t('foreignShare')} value={yesNo(legal.foreignParticipation)} />
                <FieldValue label={t('foreignOver50')} value={yesNo(legal.foreignParticipationOver50)} />
                <FieldValue label={t('managerNationality')} value={orDash(legal.managerNationality)} />
                <FieldValue label={t('productTypes')} value={legal.productTypes.length ? legal.productTypes.join(', ') : '—'} />
              </div>
              <PanelHeading title={t('departments')} />
              {legal.departments.length
                ? <div className="tag-list">{legal.departments.map((department) => <span className="tag" key={department}>{department}</span>)}</div>
                : <p className="muted-note">{t('noDepartments')}</p>}
              <PanelHeading title={t('companyDocuments')} />
              <DocumentRow label={t('articles')} document={legal.articles} />
              <DocumentRow label={t('traderCard')} document={legal.traderCard} />
              {showCentralBank && <DocumentRow label={t('centralBankCertificate')} document={legal.centralBankAuthorization} />}
            </StepPanel>
          )}
          {companyTab === 'sales' && (
            <StepPanel {...panelFor('sales')} trailing={<span className="document-counter">{dossier.salesPoints.length}</span>}>
              {dossier.salesPoints.length
                ? dossier.salesPoints.map((location, index) => <LocationCard key={location.uuid ?? index} title={`${t('sales')} ${index + 1}`} location={location} />)
                : <EmptyState icon={<StorefrontRounded />} text={t('noSalesPoints')} />}
            </StepPanel>
          )}
          {companyTab === 'storage' && (
            <StepPanel {...panelFor('storage')} trailing={<span className="document-counter">{dossier.storagePoints.length}</span>}>
              {dossier.storagePoints.length
                ? dossier.storagePoints.map((warehouse, index) => (
                  <LocationCard key={warehouse.uuid ?? index} title={`${t('store')} ${index + 1}`} location={warehouse} icon={<WarehouseRounded />}>
                    <div className="location-grid location-extra">
                      <FieldValue label={t('depotType')} value={orDash(warehouse.depotType)} />
                      <FieldValue label={t('rental')} value={warehouse.rented ? t('yes') : t('no')} />
                    </div>
                    {warehouse.rented && (warehouse.leaseContract
                      ? <DocumentRow label={t('contract')} document={warehouse.leaseContract} />
                      : <Alert severity="warning" className="lease-missing">{t('leaseContractMissing')}</Alert>)}
                  </LocationCard>
                ))
                : <EmptyState icon={<WarehouseRounded />} text={t('noStorage')} />}
            </StepPanel>
          )}
          {companyTab === 'delegates' && (
            <StepPanel {...panelFor('delegates')}>
              <PanelHeading title={t('legalRepresentatives')} trailing={<span className="document-counter">{dossier.legalRepresentatives.length}</span>} />
              {dossier.legalRepresentatives.length
                ? dossier.legalRepresentatives.map((person, index) => (
                  <div className="person-card" key={person.uuid ?? index}>
                    <div className="person-title">
                      <div><strong>{orDash(person.latinName)}</strong>{person.arabicName && <small dir="rtl">{person.arabicName}</small>}</div>
                      <StatusPill status={person.account.status} code={person.account.code} />
                    </div>
                    {person.identityCertified
                      ? <span className="sync-label"><VerifiedUserRounded /> {t('identityCertified')}</span>
                      : <span className="sync-label warning"><WarningAmberRounded /> {t('passportToCheck')}</span>}
                    <div className="location-grid location-extra">
                      <FieldValue label={t('position')} value={orDash(person.role)} />
                      <FieldValue label={t('contactEmail')} value={orDash(person.email)} dir="ltr" />
                      <FieldValue label={t('phone')} value={orDash(person.phone)} dir="ltr" />
                      {!person.identityCertified && <>
                        <FieldValue label={t('nationality')} value={orDash(person.nationality)} />
                        <FieldValue label={t('passportNumber')} value={orDash(person.passportNumber)} dir="ltr" />
                      </>}
                    </div>
                    {!person.identityCertified && <DocumentRow label={t('passport')} document={person.passport} />}
                  </div>
                ))
                : <EmptyState icon={<GroupsRounded />} text={t('noRepresentatives')} />}
              <PanelHeading title={t('stepDelegates')} trailing={<span className="document-counter">{dossier.delegates.length}</span>} />
              {dossier.delegates.length
                ? (
                  <div className="table-scroll"><table className="data-table">
                    <thead><tr><th>{t('fullName')}</th><th>{t('contactEmail')}</th><th>{t('post')}</th><th>{t('accountStatus')}</th><th>{t('startDate')}</th><th>{t('endDate')}</th></tr></thead>
                    <tbody>{dossier.delegates.map((delegate, index) => (
                      <tr key={delegate.uuid ?? index}>
                        <td><strong className="table-primary">{orDash(delegate.latinName)}</strong>{delegate.arabicName && <small className="table-secondary" dir="rtl">{delegate.arabicName}</small>}</td>
                        <td dir="ltr">{orDash(delegate.email)}</td>
                        <td>{orDash(delegate.post)}</td>
                        <td><StatusPill status={delegate.account.status} code={delegate.account.code} /></td>
                        <td>{formatDate(delegate.startDate, language)}</td>
                        <td>{formatDate(delegate.endDate, language)}</td>
                      </tr>
                    ))}</tbody>
                  </table></div>
                )
                : <EmptyState icon={<GroupsRounded />} text={t('noDelegates')} />}
            </StepPanel>
          )}
          {companyTab === 'decision' && (
            <div className="panel detail-panel decision-panel">
              <PanelHeading title={t('decisionTitle')} caption={t('ministry')} trailing={<StatusPill status={dossier.status.status} code={dossier.status.code} />} />
              <div className="decision-summary"><span className="decision-icon"><ShieldRounded /></span><div><strong>{dossier.companyName ?? dossier.uuid}</strong><p>{t('decisionHint')}</p></div></div>
              <div className="dossier-steps-summary">
                <strong>{t('stepsSummary')}</strong>
                {dossier.steps.length
                  ? (
                    <ol>
                      {dossier.steps.map((step) => (
                        <li key={step.code}>
                          <span className="step-summary-name">{stepName(step)}</span>
                          <StatusPill status={step.status.status} code={step.status.code} />
                          {step.comment && <small className="step-summary-motif">{t('stepMotif')}: {step.comment}</small>}
                        </li>
                      ))}
                    </ol>
                  )
                  : <p className="step-summary-missing">{t('noSteps')}</p>}
              </div>
              {dossierLocked && <Alert severity={dossier.status.status === 'changes' ? 'warning' : 'info'} className="decision-locked">{dossier.status.status === 'changes' ? t('decisionLockedChanges') : t('decisionLockedFinal')}</Alert>}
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
            <div className="aside-info-row"><span>{t('companyState')}</span><StatusPill status={dossier.status.status} code={dossier.status.code} /></div>
            <div className="aside-info-row"><span>{t('submissionNumber')}</span><strong>{orDash(dossier.submissionNumber)}</strong></div>
            <div className="aside-info-row"><span>{t('submitted')}</span><strong>{formatDateTime(dossier.submittedAt, language)}</strong></div>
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

type StepPanelProps = { title: string; caption: string; step: DossierStepView | undefined; hasSteps: boolean; trailing?: ReactNode; children: ReactNode }

function StepPanel({ title, caption, step, hasSteps, trailing, children }: StepPanelProps) {
  const { language, t } = useI18n()
  return (
    <div className="panel detail-panel">
      <PanelHeading title={title} caption={caption} trailing={trailing} />
      {step && (
        <div className="step-status-row">
          <span>{t('stepStatus')}</span>
          <StatusPill status={step.status.status} code={step.status.code} />
          {step.decidedAt && <small>{t('decidedOn').replace('{date}', formatDateTime(step.decidedAt, language))}</small>}
          {step.comment && <Alert severity="warning" className="step-motif"><strong>{t('stepMotif')}:</strong> {step.comment}</Alert>}
        </div>
      )}
      {!step && hasSteps && <Alert severity="info" className="step-motif">{t('stepMissing')}</Alert>}
      {children}
    </div>
  )
}
