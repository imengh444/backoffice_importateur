import { useCallback, useEffect, useState } from 'react'

export type Route =
  | { page: 'dashboard' | 'operations' }
  /** `search` keeps the list filters in the URL (`?statut=…&page=…`). */
  | { page: 'companies'; search?: string }
  | { page: 'company-detail'; uuid: string }
  /** `redirect`: in-app path (without base) to reopen after signing in, e.g. `/dossiers/{uuid}`. */
  | { page: 'login'; redirect?: string }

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
  if (section === 'login') return { page: 'login', redirect: safeRedirect(new URLSearchParams(search).get('redirect')) }
  return { page: 'dashboard' }
}

/** Only same-app absolute paths are accepted as redirect targets (no `//host`, no scheme, no loop to /login). */
export function safeRedirect(target: string | null | undefined) {
  if (!target || !target.startsWith('/') || target.startsWith('//') || target.includes('\\')) return undefined
  return /^\/login(?:[/?#]|$)/.test(target) ? undefined : target
}

/** Route of an in-app path such as the login `redirect` target. */
export function routeFromTarget(target: string): Route {
  const index = target.indexOf('?')
  return index < 0 ? parseRoute(`${base}${target}`) : parseRoute(`${base}${target.slice(0, index)}`, target.slice(index))
}

const normalizeSearch = (search?: string) => {
  const query = (search ?? '').replace(/^\?/, '')
  return query ? `?${query}` : ''
}

/** Path of a route inside the app, without the base URL. */
export function routeTarget(route: Route) {
  switch (route.page) {
    case 'company-detail': return `/dossiers/${encodeURIComponent(route.uuid)}`
    case 'companies': return `/dossiers${normalizeSearch(route.search)}`
    case 'operations': return '/operations'
    case 'login': return route.redirect ? `/login?${new URLSearchParams({ redirect: route.redirect })}` : '/login'
    default: return '/'
  }
}

export const routePath = (route: Route) => `${base}${routeTarget(route)}`

/** Minimal history-based router: /, /dossiers(?query), /dossiers/:uuid, /operations and /login(?redirect=). */
export function useRoute() {
  const [route, setRoute] = useState<Route>(() => parseRoute(window.location.pathname, window.location.search))

  useEffect(() => {
    const onPopState = () => setRoute(parseRoute(window.location.pathname, window.location.search))
    window.addEventListener('popstate', onPopState)
    return () => window.removeEventListener('popstate', onPopState)
  }, [])

  const navigate = useCallback((next: Route, options: { keepScroll?: boolean; replace?: boolean } = {}) => {
    const path = routePath(next)
    if (options.replace) window.history.replaceState(null, '', path)
    else if (path !== `${window.location.pathname}${window.location.search}`) window.history.pushState(null, '', path)
    setRoute(next)
    if (!options.keepScroll) window.scrollTo(0, 0)
  }, [])

  return [route, navigate] as const
}
