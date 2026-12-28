import { useCallback, useEffect, useState } from 'react'
import { fetchDossier } from '../api/agentDossiers'
import type { ApiError } from '../api/httpClient'
import { toApiError } from '../api/apiErrorMessage'
import type { DossierView } from '../types'
import type { StatutDossier } from '../api/dossier.enums'

export type DossierState =
  | { kind: 'loading' }
  | { kind: 'error'; error: ApiError }
  | { kind: 'ready'; dossier: DossierView; refreshing: boolean; refreshError: ApiError | null }

/** Loads one dossier. Mount it with `key={uuid}` so a new UUID starts from a clean state. */
export function useDossier(uuid: string) {
  const [state, setState] = useState<DossierState>({ kind: 'loading' })
  const [requestId, setRequestId] = useState(0)

  useEffect(() => {
    const controller = new AbortController()
    fetchDossier(uuid, controller.signal)
      .then((dossier) => setState({ kind: 'ready', dossier, refreshing: false, refreshError: null }))
      .catch((error: unknown) => {
        if (controller.signal.aborted) return
        const apiError = toApiError(error)
        // A failed refresh keeps the dossier already on screen.
        setState((previous) => previous.kind === 'ready'
          ? { ...previous, refreshing: false, refreshError: apiError }
          : { kind: 'error', error: apiError })
      })
    return () => controller.abort()
  }, [uuid, requestId])

  const reload = useCallback(() => {
    setState((previous) => previous.kind === 'ready' ? { ...previous, refreshing: true, refreshError: null } : { kind: 'loading' })
    setRequestId((id) => id + 1)
  }, [])

  /** Shows the outcome of a decision straight away, until the refreshed dossier arrives. */
  const setStatus = useCallback((status: StatutDossier) => {
    setState((previous) => previous.kind === 'ready' ? { ...previous, dossier: { ...previous.dossier, status } } : previous)
  }, [])

  return { state, reload, setStatus }
}
