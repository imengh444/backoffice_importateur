import { Button, Dialog, DialogActions, DialogContent, DialogTitle, IconButton } from '@mui/material'
import { CloseRounded, DownloadRounded } from '@mui/icons-material'
import { statusLabels } from '../../i18n'
import { useI18n } from '../../i18nContext'
import type { OperationRecord } from '../../types'

type ExportDialogProps = {
  operations: OperationRecord[]
  onClose: () => void
}

export function ExportDialog({ operations, onClose }: ExportDialogProps) {
  const { language, t } = useI18n()

  const exportCsv = () => {
    const rows = [
      [t('reference'), t('importer'), t('supplier'), t('submitted'), t('decision')],
      ...operations.map((operation) => [
        operation.id,
        operation.importer,
        operation.supplier,
        operation.submitted,
        statusLabels[language][operation.status],
      ]),
    ]
    const csv = rows.map((row) => row.map((cell) => `"${cell.replaceAll('"', '""')}"`).join(',')).join('\n')
    const url = URL.createObjectURL(new Blob([`\uFEFF${csv}`], { type: 'text/csv;charset=utf-8' }))
    const anchor = document.createElement('a')
    anchor.href = url
    anchor.download = 'importers-dashboard-demo.csv'
    anchor.click()
    URL.revokeObjectURL(url)
    onClose()
  }

  return (
    <Dialog open onClose={onClose} fullWidth maxWidth="xs">
      <DialogTitle className="modal-title">{t('exportReady')}<IconButton onClick={onClose}><CloseRounded /></IconButton></DialogTitle>
      <DialogContent><div className="export-modal-icon"><DownloadRounded /></div><p className="modal-copy">{t('exportDescription')}</p><div className="export-summary"><span>{t('period')}</span><strong>01/10/2026 — 21/10/2026</strong><span>{t('scope')}</span><strong>{t('ministry')}</strong></div></DialogContent>
      <DialogActions><Button onClick={onClose}>{t('close')}</Button><Button variant="contained" startIcon={<DownloadRounded />} onClick={exportCsv}>{t('download')}</Button></DialogActions>
    </Dialog>
  )
}
