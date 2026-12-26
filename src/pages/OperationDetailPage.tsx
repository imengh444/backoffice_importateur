import { Button, Divider } from '@mui/material'
import {
  ArrowBackRounded,
  AssignmentTurnedInRounded,
  CheckCircleRounded,
  ChevronRightRounded,
  DescriptionRounded,
  HelpOutlineRounded,
  Inventory2Rounded,
  LocalShippingRounded,
  ShieldRounded,
  TaskAltRounded,
  WarningAmberRounded,
} from '@mui/icons-material'
import { StatusPill } from '../components/StatusPill'
import { FieldValue } from '../components/FieldValue'
import { PanelHeading } from '../components/PanelHeading'
import { PageHeading } from '../components/PageHeading'
import { DocumentRow } from '../components/DocumentRow'
import { useState } from 'react'
import { useI18n } from '../i18nContext'
import { statusLabels } from '../i18n'
import { OperationDecisionDialog, type OperationDecision } from '../components/dialogs/OperationDecisionDialog'
import type { OperationRecord, OperationTab, Page } from '../types'

type OperationDetailPageProps = {
  operation: OperationRecord
  onNavigate: (page: Page) => void
  onUpdate: (id: string, patch: Partial<OperationRecord>) => void
  notify: (message: string) => void
}

export function OperationDetailPage({ operation, onNavigate, onUpdate, notify }: OperationDetailPageProps) {
  const { language, t } = useI18n()
  const [operationTab, setOperationTab] = useState<OperationTab>('overview')
  const [dialog, setDialog] = useState<OperationDecision | null>(null)
  const openDialog = (kind: OperationDecision) => setDialog(kind)

  return (
    <>
      <div className="detail-back-row">
        <button className="back-link" onClick={() => onNavigate('operations')}><ArrowBackRounded /> {t('back')}</button>
        <span className="detail-context">{t('operations')} <ChevronRightRounded /> {operation.id}</span>
      </div>
      <PageHeading kicker={t('ministry')} title={`${t('operationTitle')} ${operation.id}`} subtitle={t('operationSubtitle')} icon={<Inventory2Rounded />} trailing={<StatusPill status={operation.status} />} />
      {!operation.assigned && <div className="take-charge-banner"><span className="take-charge-icon"><AssignmentTurnedInRounded /></span><div><strong>{t('takeCharge')}</strong><p>{t('takeChargeHint')}</p></div><Button variant="contained" onClick={() => { onUpdate(operation.id, { assigned: true, status: 'inProgress' }); notify(t('chargeSaved')) }}>{t('takeCharge')}</Button></div>}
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
                  <FieldValue label={t('legalName')} value={operation.importer} />
                  <FieldValue label={t('rne')} value="1234567A" />
                  <FieldValue label={t('representative')} value="Foulen Ben Foulen" />
                  <FieldValue label={t('companyState')} value={statusLabels[language].verified} />
                </div>
              </div>
              <div className="panel detail-panel">
                <PanelHeading title={t('operationTitle')} caption={operation.id} />
                <div className="fields-grid">
                  <FieldValue label={t('invoice')} value="PF-2026-000312" />
                  <FieldValue label={t('invoiceDate')} value="20/08/2026" />
                  <FieldValue label={t('amount')} value="10 000,00 EUR" />
                  <FieldValue label={t('submitted')} value={operation.submitted} />
                </div>
              </div>
              <div className="panel detail-panel">
                <PanelHeading title={t('supplier')} caption="EURO SUPPLIES SPA" trailing={<span className="sync-label"><CheckCircleRounded /> {t('verifiedSupplier')}</span>} />
                <div className="fields-grid">
                  <FieldValue label={t('exporter')} value={operation.supplier} />
                  <FieldValue label={t('country')} value={language === 'ar' ? 'إيطاليا' : language === 'fr' ? 'Italie' : 'Italy'} />
                  <FieldValue label={t('institution')} value={t('ministry')} />
                  <FieldValue label={t('decision')} value={statusLabels[language][operation.status]} />
                </div>
              </div>
            </>
          )}
          {operationTab === 'products' && (
            <>
              <div className="panel detail-panel product-review-card">
                <PanelHeading title={`${t('product')} 1 · 9503 00 00 000`} caption={t('ministry')} trailing={<StatusPill status={operation.opinion} />} />
                <div className="product-title"><span className="product-icon"><LocalShippingRounded /></span><div><strong>{language === 'ar' ? 'ألعاب تركيب للأطفال (3 سنوات فما فوق)' : language === 'fr' ? 'Jouets de construction pour enfants (3 ans et +)' : 'Construction toys for children (age 3+)'}</strong><small>{t('description')}</small></div></div>
                <div className="fields-grid product-fields">
                  <FieldValue label={t('quantity')} value={language === 'ar' ? '١٬٢٠٠ وحدة' : language === 'fr' ? '1 200 unités' : '1,200 units'} />
                  <FieldValue label={t('value')} value="2 400,00 EUR" />
                </div>
                <Divider />
                <div className="technical-files"><strong>{t('technicalFile')}</strong><DocumentRow name="maquette_produit.pdf" size="1.4 Mo" status="verified" compact /><DocumentRow name="certificat_conformite.pdf" size="720 Ko" status="verified" compact /><DocumentRow name="rapport_analyse.pdf" size="2.1 Mo" status="verified" compact /></div>
                <div className="product-actions">
                  <div><small>{t('myOpinion')}</small><StatusPill status={operation.opinion} /></div>
                  <Button variant="contained" onClick={() => { openDialog('opinion') }}>{t('makeDecision')}</Button>
                  <Button variant="outlined" color="warning" onClick={() => openDialog('correction')}>{t('correction')}</Button>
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
            <div className="aside-info-row"><span>{t('myDecision')}</span><StatusPill status={operation.status} /></div>
            <div className="aside-info-row"><span>{t('myProducts')}</span><strong>{operation.products}</strong></div>
            <div className="aside-info-row"><span>{t('assigned')}</span><strong>{operation.assigned ? t('agent') : t('notAssigned')}</strong></div>
            <div className="aside-note"><HelpOutlineRounded /><span>{t('decisionHint')}</span></div>
          </div>
          <div className="panel aside-panel action-aside">
            <span className="aside-title-icon"><AssignmentTurnedInRounded /></span><strong>{t('decisionTitle')}</strong><p>{t('decisionHint')}</p>
            <Button fullWidth variant="contained" disabled={!operation.assigned} onClick={() => { openDialog('final') }}>{t('confirmDecision')}</Button>
          </div>
        </aside>
      </div>
      {dialog && (
        <OperationDecisionDialog
          kind={dialog}
          onClose={() => setDialog(null)}
          onSave={(patch, message) => {
            onUpdate(operation.id, patch)
            notify(message)
            setDialog(null)
          }}
        />
      )}
    </>
  )
}
