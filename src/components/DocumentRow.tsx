import { DescriptionRounded, FileDownloadOutlined } from '@mui/icons-material'
import { documentDownloadUrl } from '../api/agentDossiers'
import { formatContentType, formatFileSize } from '../format'
import { useI18n } from '../i18nContext'
import type { DocumentView } from '../types'

export function DocumentRow({ label, document }: { label: string; document: DocumentView | null }) {
  const { language, t } = useI18n()
  const href = document ? documentDownloadUrl(document.code) : null
  const details = document ? [document.name, formatContentType(document.contentType), formatFileSize(document.sizeBytes, language)].filter(Boolean).join(' · ') : ''
  return (
    <div className={`document-row ${document ? '' : 'missing'}`}>
      <span className="document-icon"><DescriptionRounded /></span>
      <span className="document-copy">
        <strong>{label}</strong>
        <small>{document ? details || '—' : t('noDocument')}</small>
      </span>
      {document && (href
        ? <a className="download-document" href={href} target="_blank" rel="noopener noreferrer" aria-label={`${t('openDocument')} · ${label}`} title={t('openDocument')}><FileDownloadOutlined /></a>
        : <span className="download-document-wrap" title={t('downloadUnavailable')}><button type="button" className="download-document" disabled aria-label={`${t('downloadUnavailable')} · ${label}`}><FileDownloadOutlined /></button></span>)}
    </div>
  )
}
