import { DescriptionRounded, OpenInNewRounded } from '@mui/icons-material'
import { API_BASE_URL } from '../api/agentDossiers'
import { useI18n } from '../i18nContext'
import type { DocumentView } from '../types'

// Relative document links are served by the API; only http(s) links are rendered.
function resolveDocumentUrl(url: string | null) {
  if (!url) return null
  try {
    const resolved = new URL(url, `${API_BASE_URL}/`)
    return resolved.protocol === 'http:' || resolved.protocol === 'https:' ? resolved.href : null
  } catch {
    return null
  }
}

export function DocumentRow({ label, document }: { label: string; document: DocumentView | null }) {
  const { language, t } = useI18n()
  const href = resolveDocumentUrl(document?.url ?? null)
  const size = document?.sizeBytes != null
    ? new Intl.NumberFormat(language, document.sizeBytes >= 1_000_000
      ? { style: 'unit', unit: 'megabyte', maximumFractionDigits: 1 }
      : { style: 'unit', unit: 'kilobyte', maximumFractionDigits: 0 }).format(document.sizeBytes >= 1_000_000 ? document.sizeBytes / 1_000_000 : Math.max(1, document.sizeBytes / 1_000))
    : null
  return (
    <div className={`document-row ${document ? '' : 'missing'}`}>
      <span className="document-icon"><DescriptionRounded /></span>
      <span className="document-copy">
        <strong>{label}</strong>
        <small>{document ? [document.name, size].filter(Boolean).join(' · ') : t('noDocument')}</small>
      </span>
      {href && <a className="download-document" href={href} target="_blank" rel="noopener noreferrer" aria-label={`${t('openDocument')} · ${label}`} title={t('openDocument')}><OpenInNewRounded /></a>}
    </div>
  )
}
