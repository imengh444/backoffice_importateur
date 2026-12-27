import { statusLabels } from '../i18n'
import { useI18n } from '../i18nContext'
import type { Status } from '../types'

/** Known statuses are translated; an unmapped backend `code` is shown as received; nothing at all shows "—". */
export function StatusPill({ status, code }: { status: Status | null; code?: string | null }) {
  const { language } = useI18n()
  return (
    <span className={`status-pill status-${status ?? 'unknown'}`}>
      <span className="status-dot" />
      {status ? statusLabels[language][status] : code ? <span className="status-code">{code}</span> : '—'}
    </span>
  )
}
