import type { Language } from './i18n'

const localDatePattern = /^(\d{4})-(\d{2})-(\d{2})$/

/** Parses an Instant (ISO-8601 date-time) or a LocalDate ("YYYY-MM-DD", read as a local calendar day). */
function parseDate(value: string) {
  const local = localDatePattern.exec(value)
  const date = local ? new Date(Number(local[1]), Number(local[2]) - 1, Number(local[3])) : new Date(value)
  return Number.isNaN(date.getTime()) ? null : date
}

/** Calendar date in the UI language; unparsable values are shown as received. */
export function formatDate(value: string | null, language: Language) {
  if (!value) return '—'
  const date = parseDate(value)
  return date ? new Intl.DateTimeFormat(language, { dateStyle: 'medium' }).format(date) : value
}

/** Date and time in the UI language (for Instant values). */
export function formatDateTime(value: string | null, language: Language) {
  if (!value) return '—'
  const date = parseDate(value)
  if (!date) return value
  if (localDatePattern.test(value)) return formatDate(value, language)
  return new Intl.DateTimeFormat(language, { dateStyle: 'medium', timeStyle: 'short' }).format(date)
}

export function formatFileSize(bytes: number | null, language: Language) {
  if (bytes === null || bytes < 0) return null
  if (bytes < 1_000) return new Intl.NumberFormat(language, { style: 'unit', unit: 'byte', unitDisplay: 'short' }).format(bytes)
  const [unit, divisor] = bytes >= 1_000_000 ? ['megabyte', 1_000_000] as const : ['kilobyte', 1_000] as const
  return new Intl.NumberFormat(language, { style: 'unit', unit, maximumFractionDigits: unit === 'megabyte' ? 1 : 0 }).format(bytes / divisor)
}

const contentTypeLabels: Record<string, string> = {
  'application/pdf': 'PDF',
  'image/jpeg': 'JPEG',
  'image/png': 'PNG',
  'application/msword': 'DOC',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document': 'DOCX',
}

/** Short label for a MIME type ("application/pdf" → "PDF"); unknown types are shown as received. */
export function formatContentType(contentType: string | null) {
  if (!contentType) return null
  const mime = contentType.split(';')[0].trim().toLowerCase()
  return contentTypeLabels[mime] ?? contentType
}
