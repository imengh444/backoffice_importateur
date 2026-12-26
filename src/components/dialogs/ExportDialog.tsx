import { Button, Dialog, DialogActions, DialogContent, DialogTitle, IconButton } from '@mui/material'
import { CloseRounded, DownloadRounded } from '@mui/icons-material'
import { useI18n } from '../../i18nContext'

// No reporting endpoint exists yet, so there is nothing to export and the download stays disabled.
export function ExportDialog({ onClose }: { onClose: () => void }) {
  const { t } = useI18n()
  return (
    <Dialog open onClose={onClose} fullWidth maxWidth="xs">
      <DialogTitle className="modal-title">{t('export')}<IconButton onClick={onClose} aria-label={t('close')}><CloseRounded /></IconButton></DialogTitle>
      <DialogContent>
        <div className="export-modal-icon"><DownloadRounded /></div>
        <p className="modal-copy">{t('exportDescription')}</p>
        <div className="export-summary"><span>{t('period')}</span><strong>—</strong><span>{t('scope')}</span><strong>{t('ministry')}</strong></div>
        <p className="modal-copy export-empty">{t('exportEmpty')}</p>
      </DialogContent>
      <DialogActions><Button onClick={onClose}>{t('close')}</Button><Button variant="contained" startIcon={<DownloadRounded />} disabled>{t('download')}</Button></DialogActions>
    </Dialog>
  )
}
