import { Alert, Avatar, Button, Chip, Divider } from '@mui/material'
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
  ShieldRounded,
  StorefrontRounded,
  WarehouseRounded,
} from '@mui/icons-material'
import { StatusPill } from '../components/StatusPill'
import { FieldValue } from '../components/FieldValue'
import { PanelHeading } from '../components/PanelHeading'
import { PageHeading } from '../components/PageHeading'
import { DocumentRow } from '../components/DocumentRow'
import { LocationCard } from '../components/LocationCard'
import { useState } from 'react'
import { useI18n } from '../i18nContext'
import { DossierDecisionDialog, type DossierDecision } from '../components/dialogs/DossierDecisionDialog'
import type { CompanyRecord, CompanyTab, Page, Status } from '../types'

const lockedDossierStatuses: Status[] = ['verified', 'rejected', 'changes']

type CompanyDetailPageProps = {
  company: CompanyRecord
  onNavigate: (page: Page) => void
  onStatusChange: (id: string, status: Status) => void
  notify: (message: string) => void
}

export function CompanyDetailPage({ company, onNavigate, onStatusChange, notify }: CompanyDetailPageProps) {
  const { language, t } = useI18n()
  const [companyTab, setCompanyTab] = useState<CompanyTab>('general')
  const [decisionDialog, setDecisionDialog] = useState<DossierDecision | null>(null)
  const dossierLocked = lockedDossierStatuses.includes(company.status)
  const openDossierDecision = (kind: DossierDecision) => setDecisionDialog(kind)

  return (
    <>
      <div className="detail-back-row">
        <button className="back-link" onClick={() => onNavigate('companies')}><ArrowBackRounded /> {t('back')}</button>
        <span className="detail-context">{t('companies')} <ChevronRightRounded /> {company.name}</span>
      </div>
      <PageHeading
        kicker={`${t('rne')} · ${company.rne}`}
        title={company.name}
        subtitle={t('companySubtitle')}
        icon={<BusinessRounded />}
        trailing={<StatusPill status={company.status} />}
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
                  <FieldValue label={t('rne')} value={company.rne} />
                  <FieldValue label={t('legalName')} value={company.name} />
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
                  <FieldValue label={t('email')} value={company.email} />
                  <FieldValue label={t('phone')} value="+216 71 555 220" />
                  <FieldValue label={t('website')} value="www.societetunisinneimport.tn" />
                </div>
              </div>
            </>
          )}
          {companyTab === 'legal' && (
            <div className="panel detail-panel">
              <PanelHeading title={t('companyDocuments')} caption={t('dataDemo')} trailing={<span className="document-counter">2 / 2</span>} />
              <DocumentRow name="statuts_societe.pdf" size="1.2 Mo" status="verified" />
              <DocumentRow name="autorisation_bct.pdf" size="820 Ko" status="verified" />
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
              <DocumentRow name="contrat_location.pdf" size="540 Ko" status="verified" />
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
                  ].map(([name, email, role, status]) => <tr key={email}><td><strong className="table-primary">{name}</strong></td><td>{email}</td><td>{role}</td><td><StatusPill status={status === 'active' ? 'verified' : 'waiting'} /></td></tr>)}
                </tbody></table></div>
              <div className="representative-card"><Avatar className="delegate-avatar">FB</Avatar><div><small>{t('representative')}</small><strong>Foulen Ben Foulen</strong><span>{t('manager')} · {t('mobileIdCertified')}</span></div><Chip size="small" color="success" label={t('verified')} /></div>
            </div>
          )}
          {companyTab === 'decision' && (
            <div className="panel detail-panel decision-panel">
              <PanelHeading title={t('decisionTitle')} caption={t('ministry')} trailing={<StatusPill status={company.status} />} />
              <div className="decision-summary"><span className="decision-icon"><ShieldRounded /></span><div><strong>{company.name}</strong><p>{t('decisionHint')}</p></div></div>
              <div className="automatic-checks"><strong>{language === 'ar' ? 'الفحوصات الآلية' : language === 'fr' ? 'Contrôles automatiques' : 'Automated checks'}</strong>
                <span><CheckCircleRounded /> {t('rneStatus')} · {t('active')}</span><span><CheckCircleRounded /> {t('cnss')} · {t('active')}</span><span><CheckCircleRounded /> {t('representative')} · {t('verified')}</span>
              </div>
              {dossierLocked && <Alert severity={company.status === 'changes' ? 'warning' : 'info'} className="decision-locked">{company.status === 'changes' ? t('decisionLockedChanges') : t('decisionLockedFinal')}</Alert>}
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
            <div className="aside-info-row"><span>{t('companyState')}</span><StatusPill status={company.status} /></div>
            <div className="aside-info-row"><span>{t('submitted')}</span><strong>{company.submitted}</strong></div>
            <div className="aside-info-row"><span>{t('dataDemo')}</span><strong>RNE · CNSS</strong></div>
            <div className="aside-note"><HelpOutlineRounded /><span>{t('decisionHint')}</span></div>
          </div>
          <div className="panel aside-panel help-panel">
            <span className="help-shield"><ShieldRounded /></span><strong>{language === 'ar' ? 'بيانات محمية' : language === 'fr' ? 'Périmètre sécurisé' : 'Secure scope'}</strong>
            <p>{t('restrictedData')}</p>
          </div>
        </aside>
      </div>
      {decisionDialog && (
        <DossierDecisionDialog
          kind={decisionDialog}
          company={company}
          onClose={() => setDecisionDialog(null)}
          onDecided={(status, message) => {
            onStatusChange(company.id, status)
            notify(message)
            setDecisionDialog(null)
          }}
        />
      )}
    </>
  )
}
