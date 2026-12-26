import { statusLabels } from '../i18n'
import { useI18n } from '../i18nContext'
import type { Status } from '../types'

export function StatusPill({ status }: { status: Status | null }) {
  const { language, t } = useI18n()
  return (
    <span className={`status-pill status-${status ?? 'unknown'}`}>
      <span className="status-dot" />
      {status ? statusLabels[language][status] : t('statusUnknown')}
    </span>
  )
}
