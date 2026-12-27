import { useI18n } from '../i18nContext'
import { isKnownStatus, statusLabel, statusTone, type StatusKind } from '../statusDisplay'

/** Known codes are translated (dossier.enums.ts); an unknown backend code is shown as received; no code shows "—". */
export function StatusPill({ kind, code }: { kind: StatusKind; code: string | null | undefined }) {
  const { language } = useI18n()
  return (
    <span className={`status-pill status-${statusTone(kind, code) ?? 'unknown'}`}>
      <span className="status-dot" />
      {!code ? '—' : isKnownStatus(kind, code) ? statusLabel(kind, code, language) : <span className="status-code">{code}</span>}
    </span>
  )
}
