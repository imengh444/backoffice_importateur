import { useCallback, useEffect, useState } from 'react'
import type { Page } from './types'

export type Route = { page: Exclude<Page, 'company-detail'> } | { page: 'company-detail'; uuid: string }

const base = import.meta.env.BASE_URL.replace(/\/+$/, '')

const decode = (segment: string) => {
  try {
    return decodeURIComponent(segment)
  } catch {
    return segment
  }
}

export function parseRoute(pathname: string): Route {
  const path = base && pathname.startsWith(base) ? pathname.slice(base.length) : pathname
  const [section, id] = path.split('/').filter(Boolean)
  if (section === 'dossiers') return id ? { page: 'company-detail', uuid: decode(id) } : { page: 'companies' }
  if (section === 'operations') return { page: 'operations' }
  return { page: 'dashboard' }
}

export function routePath(route: Route) {
  const path = route.page === 'company-detail'
    ? `/dossiers/${encodeURIComponent(route.uuid)}`
    : route.page === 'companies' ? '/dossiers' : route.page === 'operations' ? '/operations' : '/'
  return `${base}${path}`
}

/** Minimal history-based router: /, /dossiers, /dossiers/:uuid and /operations. */
export function useRoute() {
  const [route, setRoute] = useState<Route>(() => parseRoute(window.location.pathname))

  useEffect(() => {
    const onPopState = () => setRoute(parseRoute(window.location.pathname))
    window.addEventListener('popstate', onPopState)
    return () => window.removeEventListener('popstate', onPopState)
  }, [])

  const navigate = useCallback((next: Route) => {
    const path = routePath(next)
    if (path !== window.location.pathname) window.history.pushState(null, '', path)
    setRoute(next)
    window.scrollTo(0, 0)
  }, [])

  return [route, navigate] as const
}
