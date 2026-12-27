import { useCallback, useEffect, useState } from 'react'

export type Route =
  | { page: 'dashboard' | 'operations' }
  /** `search` keeps the list filters in the URL (`?statut=…&page=…`). */
  | { page: 'companies'; search?: string }
  | { page: 'company-detail'; uuid: string }

const base = import.meta.env.BASE_URL.replace(/\/+$/, '')

const decode = (segment: string) => {
  try {
    return decodeURIComponent(segment)
  } catch {
    return segment
  }
}

export function parseRoute(pathname: string, search = ''): Route {
  const path = base && pathname.startsWith(base) ? pathname.slice(base.length) : pathname
  const [section, id] = path.split('/').filter(Boolean)
  if (section === 'dossiers') return id ? { page: 'company-detail', uuid: decode(id) } : { page: 'companies', search: normalizeSearch(search) }
  if (section === 'operations') return { page: 'operations' }
  return { page: 'dashboard' }
}

const normalizeSearch = (search?: string) => {
  const query = (search ?? '').replace(/^\?/, '')
  return query ? `?${query}` : ''
}

export function routePath(route: Route) {
  const path = route.page === 'company-detail'
    ? `/dossiers/${encodeURIComponent(route.uuid)}`
    : route.page === 'companies' ? `/dossiers${normalizeSearch(route.search)}` : route.page === 'operations' ? '/operations' : '/'
  return `${base}${path}`
}

/** Minimal history-based router: /, /dossiers(?query), /dossiers/:uuid and /operations. */
export function useRoute() {
  const [route, setRoute] = useState<Route>(() => parseRoute(window.location.pathname, window.location.search))

  useEffect(() => {
    const onPopState = () => setRoute(parseRoute(window.location.pathname, window.location.search))
    window.addEventListener('popstate', onPopState)
    return () => window.removeEventListener('popstate', onPopState)
  }, [])

  const navigate = useCallback((next: Route, options: { keepScroll?: boolean } = {}) => {
    const path = routePath(next)
    if (path !== `${window.location.pathname}${window.location.search}`) window.history.pushState(null, '', path)
    setRoute(next)
    if (!options.keepScroll) window.scrollTo(0, 0)
  }, [])

  return [route, navigate] as const
}
