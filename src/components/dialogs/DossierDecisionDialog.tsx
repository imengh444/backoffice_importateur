import { Alert, Button, Checkbox, CircularProgress, Dialog, DialogActions, DialogContent, DialogTitle, FormControlLabel, IconButton, TextField } from '@mui/material'
import {
  CheckCircleRounded,
  CloseRounded,
  DescriptionRounded,
  WarningAmberRounded,
} from '@mui/icons-material'
import { useState } from 'react'
import { useI18n } from '../../i18nContext'
import type { MessageKey } from '../../i18n'
import {
  ApiError,
  DOSSIER_STEP_CODES,
  corrigerDossier,
  rejeterDossier,
  validerDossier,
  type DossierStepCode,
} from '../../api/agentDossiers'
import type { CompanyRecord, Status } from '../../types'

export type DossierDecision = 'validate' | 'reject' | 'correct'

type DossierApiError = { status: number | null; detail: string }

const dossierStepLabels: Record<DossierStepCode, { label: MessageKey; description: MessageKey }> = {
  INFOS_GENERALES: { label: 'stepGeneral', description: 'stepGeneralDesc' },
  INFOS_JURIDIQUES: { label: 'stepLegal', description: 'stepLegalDesc' },
  POINTS_VENTE: { label: 'stepSales', description: 'stepSalesDesc' },
  DEPOTS_STOCKAGE: { label: 'stepStorage', description: 'stepStorageDesc' },
  DELEGUES: { label: 'stepDelegates', description: 'stepDelegatesDesc' },
}

type DossierDecisionDialogProps = {
  kind: DossierDecision
  company: CompanyRecord
  onClose: () => void
  onDecided: (status: Status, message: string) => void
}

export function DossierDecisionDialog({ kind, company, onClose, onDecided }: DossierDecisionDialogProps) {
  const { t } = useI18n()
  const [decisionComment, setDecisionComment] = useState('')
  const [rejectReason, setRejectReason] = useState('')
  const [rejectReasonTouched, setRejectReasonTouched] = useState(false)
  const [rejectConfirming, setRejectConfirming] = useState(false)
  const [correctionSteps, setCorrectionSteps] = useState<Partial<Record<DossierStepCode, string>>>({})
  const [submitting, setSubmitting] = useState(false)
  const [apiError, setApiError] = useState<DossierApiError | null>(null)

  const selectedCorrectionSteps = DOSSIER_STEP_CODES.filter((code) => correctionSteps[code] !== undefined)
  const correctionValid = selectedCorrectionSteps.length > 0 && selectedCorrectionSteps.every((code) => (correctionSteps[code] ?? '').trim() !== '')

  const closeDialog = () => {
    if (submitting) return
    onClose()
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
    if (submitting) return
    if (kind === 'reject' && !rejectReason.trim()) return
    if (kind === 'correct' && !correctionValid) return
    setSubmitting(true)
    setApiError(null)
    try {
      if (kind === 'validate') {
        await validerDossier(company.uuid, decisionComment)
        onDecided('verified', t('dossierValidated'))
      } else if (kind === 'reject') {
        await rejeterDossier(company.uuid, rejectReason)
        onDecided('rejected', t('dossierRejected'))
      } else {
        await corrigerDossier(company.uuid, {
          etapes: selectedCorrectionSteps.map((etape) => ({ etape, motif: correctionSteps[etape] ?? '' })),
          commentaire: decisionComment,
        })
        onDecided('changes', t('dossierSentBack'))
      }
    } catch (error) {
      setApiError(error instanceof ApiError ? { status: error.status, detail: error.message } : { status: null, detail: '' })
    } finally {
      setSubmitting(false)
    }
  }

    const progress = <CircularProgress size={14} color="inherit" />
    const errorAlert = apiError && (
      <Alert severity="error" className="dossier-api-error">
        {describeApiError(apiError)}
        {apiError.detail && <small className="dossier-api-detail">{t('serverMessage')}: {apiError.detail}</small>}
      </Alert>
    )
    const title = kind === 'validate' ? t('validateTitle') : kind === 'reject' ? t('rejectTitle') : t('correctTitle')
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
          <p className="modal-copy"><strong>{company.name}</strong> · {t('rne')} {company.rne}</p>
          {kind === 'validate' && <>
            <p className="modal-copy">{t('validateHint')}</p>
            {commentField}
          </>}
          {kind === 'reject' && (rejectConfirming ? <>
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
          {kind === 'correct' && <>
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
          {kind === 'reject' && rejectConfirming
            ? <Button onClick={() => setRejectConfirming(false)} disabled={submitting}>{t('previous')}</Button>
            : <Button onClick={closeDialog} disabled={submitting}>{t('cancel')}</Button>}
          {kind === 'validate' && <Button variant="contained" disabled={submitting} startIcon={submitting ? progress : <CheckCircleRounded />} onClick={submitDossierDecision}>{submitting ? t('submitting') : t('agentValidate')}</Button>}
          {kind === 'reject' && !rejectConfirming && <Button variant="contained" color="error" disabled={!rejectReason.trim()} onClick={() => { setApiError(null); setRejectConfirming(true) }}>{t('rejectContinue')}</Button>}
          {kind === 'reject' && rejectConfirming && <Button variant="contained" color="error" disabled={submitting || !rejectReason.trim()} startIcon={submitting ? progress : <CloseRounded />} onClick={submitDossierDecision}>{submitting ? t('submitting') : t('rejectConfirm')}</Button>}
          {kind === 'correct' && <Button variant="contained" color="warning" disabled={submitting || !correctionValid} startIcon={submitting ? progress : <DescriptionRounded />} onClick={submitDossierDecision}>{submitting ? t('submitting') : t('send')}</Button>}
        </DialogActions>
      </Dialog>
    )
}
