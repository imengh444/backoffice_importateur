import type { MessageKey } from '../i18n'
import { ApiError } from './agentDossiers'

export const toApiError = (error: unknown) => (error instanceof ApiError ? error : new ApiError(null, ''))

export function describeApiError(error: ApiError, t: (key: MessageKey) => string) {
  const { status } = error
  if (status === null) return t('apiErrorNetwork')
  if (status < 400) return t('apiErrorInvalidResponse')
  if (status === 400 || status === 422) return t('apiErrorBadRequest')
  if (status === 401 || status === 403) return t('apiErrorForbidden')
  if (status === 404) return t('apiErrorNotFound')
  if (status === 409) return t('apiErrorConflict')
  return t('apiErrorServer').replace('{status}', String(status))
}
