import { statusLabels } from '../i18n'
import { useI18n } from '../i18nContext'
import type { Status } from '../types'

export function StatusPill({ status }: { status: Status }) {
  const { language } = useI18n()
  return (
    <span className={`status-pill status-${status}`}>
      <span className="status-dot" />
      {statusLabels[language][status]}
    </span>
  )
}
