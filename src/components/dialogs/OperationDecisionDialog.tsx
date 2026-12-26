import { Button, Dialog, DialogActions, DialogContent, DialogTitle, FormControl, IconButton, MenuItem, Select, TextField } from '@mui/material'
import {
  CheckCircleRounded,
  CloseRounded,
  WarningAmberRounded,
} from '@mui/icons-material'
import { useState } from 'react'
import { useI18n } from '../../i18nContext'
import type { OperationRecord, Status } from '../../types'

export type OperationDecision = 'opinion' | 'correction' | 'final'

type OperationDecisionDialogProps = {
  kind: OperationDecision
  onClose: () => void
  onSave: (patch: Partial<OperationRecord>, message: string) => void
}

export function OperationDecisionDialog({ kind, onClose, onSave }: OperationDecisionDialogProps) {
  const { t } = useI18n()
  const [dialogChoice, setDialogChoice] = useState<Status>('valid')
  const [correctionReason, setCorrectionReason] = useState('documents')
  const [correctionNote, setCorrectionNote] = useState('')

  const save = () => {
    if (kind === 'opinion') onSave({ opinion: dialogChoice, status: 'inProgress' }, t('decisionSaved'))
    else if (kind === 'correction') onSave({ status: 'changes', opinion: 'changes' }, t('correctionSent'))
    else onSave({ status: dialogChoice === 'valid' ? 'verified' : 'rejected', opinion: dialogChoice }, t('decisionSaved'))
  }

  const isCorrection = kind === 'correction'
  const isFinal = kind === 'final'
  return (
    <Dialog open onClose={() => onClose()} fullWidth maxWidth="sm">
      <DialogTitle className="modal-title">{isCorrection ? t('correctionTitle') : isFinal ? t('decisionTitle') : t('makeDecision')}<IconButton onClick={() => onClose()}><CloseRounded /></IconButton></DialogTitle>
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
      <DialogActions><Button onClick={() => onClose()}>{t('close')}</Button><Button variant="contained" onClick={save}>{isCorrection ? t('sendRequest') : t('confirmDecision')}</Button></DialogActions>
    </Dialog>
  )
}
