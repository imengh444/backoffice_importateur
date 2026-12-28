import { Alert, Button, Checkbox, CircularProgress, Dialog, DialogActions, DialogContent, DialogTitle, FormControlLabel, IconButton, TextField } from '@mui/material'
import {
  CheckCircleRounded,
  CloseRounded,
  DescriptionRounded,
  WarningAmberRounded,
} from '@mui/icons-material'
import { useState } from 'react'
import { useI18n } from '../../i18nContext'
import { dossierTabDescriptions, stepName } from '../../dossierSteps'
import { tabOfStep } from '../../api/dossierMapper'
import { EtapeDossier, StatutDossier } from '../../api/dossier.enums'
import { corrigerDossier, rejeterDossier, validerDossier } from '../../api/agentDossiers'
import type { ApiError } from '../../api/httpClient'
import { describeApiError, toApiError } from '../../api/apiErrorMessage'
import type { DossierTab, DossierView } from '../../types'

export type DossierDecision = 'validate' | 'reject' | 'correct'

type CorrectionOption = { code: string; label: string | null; tab: DossierTab | null }

/** Step codes come from `etapes[].etape`; the EtapeDossier values are only used when the API sent no step. */
const correctionOptions = (dossier: DossierView): CorrectionOption[] => dossier.steps.length
  ? dossier.steps.map(({ code, label, tab }) => ({ code, label, tab }))
  : Object.values(EtapeDossier).map((code) => ({ code, label: null, tab: tabOfStep(code) }))

type DossierDecisionDialogProps = {
  kind: DossierDecision
  dossier: DossierView
  onClose: () => void
  onDecided: (status: StatutDossier, message: string) => void
}

export function DossierDecisionDialog({ kind, dossier, onClose, onDecided }: DossierDecisionDialogProps) {
  const { language, t } = useI18n()
  const options = correctionOptions(dossier)
  const [decisionComment, setDecisionComment] = useState('')
  const [rejectReason, setRejectReason] = useState('')
  const [rejectReasonTouched, setRejectReasonTouched] = useState(false)
  const [rejectConfirming, setRejectConfirming] = useState(false)
  const [correctionSteps, setCorrectionSteps] = useState<Record<string, string>>({})
  const [submitting, setSubmitting] = useState(false)
  const [apiError, setApiError] = useState<ApiError | null>(null)

  const selectedCorrectionSteps = options.map(({ code }) => code).filter((code) => correctionSteps[code] !== undefined)
  const correctionValid = selectedCorrectionSteps.length > 0 && selectedCorrectionSteps.every((code) => (correctionSteps[code] ?? '').trim() !== '')

  const closeDialog = () => {
    if (submitting) return
    onClose()
  }

  const toggleCorrectionStep = (code: string, checked: boolean) => {
    setCorrectionSteps((steps) => {
      const next = { ...steps }
      if (checked) next[code] = steps[code] ?? ''
      else delete next[code]
      return next
    })
  }

  const submitDossierDecision = async () => {
    if (submitting) return
    if (kind === 'reject' && !rejectReason.trim()) return
    if (kind === 'correct' && !correctionValid) return
    setSubmitting(true)
    setApiError(null)
    try {
      if (kind === 'validate') {
        await validerDossier(dossier.uuid, decisionComment)
        onDecided(StatutDossier.VALIDE, t('dossierValidated'))
      } else if (kind === 'reject') {
        await rejeterDossier(dossier.uuid, rejectReason)
        onDecided(StatutDossier.REJETE, t('dossierRejected'))
      } else {
        await corrigerDossier(dossier.uuid, {
          etapes: selectedCorrectionSteps.map((etape) => ({ etape, motif: correctionSteps[etape] ?? '' })),
          commentaire: decisionComment,
        })
        onDecided(StatutDossier.A_CORRIGER, t('dossierSentBack'))
      }
    } catch (error) {
      setApiError(toApiError(error))
    } finally {
      setSubmitting(false)
    }
  }

    const progress = <CircularProgress size={14} color="inherit" />
    const errorAlert = apiError && (
      <Alert severity="error" className="dossier-api-error">
        {describeApiError(apiError, t)}
        {apiError.message && <small className="dossier-api-detail">{t('serverMessage')}: {apiError.message}</small>}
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
          <p className="modal-copy"><strong>{dossier.companyName ?? '—'}</strong> · {t('taxId')} {dossier.taxId ?? '—'} · <span className="mono">{dossier.uuid}</span></p>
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
              {options.map(({ code, label, tab }, index) => {
                const checked = correctionSteps[code] !== undefined
                const motif = correctionSteps[code] ?? ''
                return (
                  <div className={`correction-step ${checked ? 'checked' : ''}`} key={code}>
                    <FormControlLabel
                      disabled={submitting}
                      control={<Checkbox size="small" checked={checked} onChange={(event) => toggleCorrectionStep(code, event.target.checked)} />}
                      label={<span className="correction-step-copy"><strong>{index + 1}. {stepName(code, language, label)}</strong>{tab && <small>{t(dossierTabDescriptions[tab])}</small>}</span>}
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
