import { useCallback, useEffect, useState } from 'react'
import { fetchDossiers, type DossierListQuery, type SortDirection } from '../api/agentDossiers'
import type { ApiError } from '../api/httpClient'
import { toApiError } from '../api/apiErrorMessage'
import type { DossierSummaryView, PageView } from '../types'

export const PAGE_SIZE_OPTIONS = [10, 20, 50, 100]
const DEFAULT_SIZE = 20
const DEFAULT_DIRECTION: SortDirection = 'asc'

/** Reads the list query from the URL: `?statut=SOUMIS&statut=EN_COURS_VALIDATION&page=1&size=20&sort=dateSoumission,desc`. */
export function parseListQuery(search: string | undefined): DossierListQuery {
  const params = new URLSearchParams(search ?? '')
  const statuts = [...new Set(params.getAll('statut').map((value) => value.trim().toUpperCase()).filter(Boolean))]
  const page = Number.parseInt(params.get('page') ?? '', 10)
  const size = Number.parseInt(params.get('size') ?? '', 10)
  const direction = params.get('sort')?.split(',')[1]?.toLowerCase()
  return {
    statuts,
    page: Number.isInteger(page) && page >= 0 ? page : 0,
    size: PAGE_SIZE_OPTIONS.includes(size) ? size : DEFAULT_SIZE,
    direction: direction === 'desc' || direction === 'asc' ? direction : DEFAULT_DIRECTION,
  }
}

/** Inverse of `parseListQuery`; default values are left out of the URL. */
export function listQuerySearch(query: DossierListQuery) {
  const params = new URLSearchParams()
  query.statuts.forEach((statut) => params.append('statut', statut))
  if (query.page > 0) params.set('page', String(query.page))
  if (query.size !== DEFAULT_SIZE) params.set('size', String(query.size))
  if (query.direction !== DEFAULT_DIRECTION) params.set('sort', `dateSoumission,${query.direction}`)
  const search = params.toString()
  return search ? `?${search}` : ''
}

export type DossierListState =
  | { kind: 'loading' }
  | { kind: 'error'; error: ApiError }
  | { kind: 'ready'; data: PageView<DossierSummaryView>; refreshing: boolean }

type Loaded =
  | { key: string; data: PageView<DossierSummaryView> }
  | { key: string; error: ApiError }

/**
 * Loads one page of GET /api/agent/dossiers for a canonical `search` (see `listQuerySearch`).
 * Filtering, sorting and paging are all done by the backend.
 */
export function useDossierList(search: string) {
  const [requestId, setRequestId] = useState(0)
  const [loaded, setLoaded] = useState<Loaded | null>(null)
  const [lastData, setLastData] = useState<PageView<DossierSummaryView> | null>(null)
  const key = `${search}#${requestId}`

  useEffect(() => {
    const controller = new AbortController()
    fetchDossiers(parseListQuery(search), controller.signal)
      .then((data) => {
        setLoaded({ key, data })
        setLastData(data)
      })
      .catch((error: unknown) => {
        if (!controller.signal.aborted) setLoaded({ key, error: toApiError(error) })
      })
    return () => controller.abort()
  }, [search, key])

  const reload = useCallback(() => setRequestId((id) => id + 1), [])

  let state: DossierListState
  if (loaded?.key === key) state = 'data' in loaded ? { kind: 'ready', data: loaded.data, refreshing: false } : { kind: 'error', error: loaded.error }
  // Keep the previous rows on screen while the next page or filter loads.
  else state = lastData ? { kind: 'ready', data: lastData, refreshing: true } : { kind: 'loading' }

  return { state, reload }
}
