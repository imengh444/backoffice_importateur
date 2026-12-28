import { useEffect, useMemo, useRef, useState } from 'react'
import { CacheProvider } from '@emotion/react'
import createCache from '@emotion/cache'
import { prefixer } from 'stylis'
import rtlPlugin from 'stylis-plugin-rtl'
import { Alert, CssBaseline, Snackbar, ThemeProvider, createTheme } from '@mui/material'
import { ShieldRounded } from '@mui/icons-material'
import type { Language } from './i18n'
import { I18nContext, createI18nValue } from './i18nContext'
import { routeFromTarget, routeTarget, useRoute } from './routing'
import { refreshDelay, startSession, useAuth, type AuthSession } from './auth/session'
import { renewSession, signOut as closeSession } from './auth/renewal'
import { Header } from './components/layout/Header'
import { ExportDialog } from './components/dialogs/ExportDialog'
import { DashboardPage } from './pages/DashboardPage'
import { CompaniesPage } from './pages/CompaniesPage'
import { CompanyDetailPage } from './pages/CompanyDetailPage'
import { OperationsPage } from './pages/OperationsPage'
import { LoginPage } from './pages/LoginPage'
import './App.css'

const rtlCache = createCache({
  key: 'mui-rtl',
  stylisPlugins: [prefixer, rtlPlugin],
})
const ltrCache = createCache({ key: 'mui' })

/** Delay before retrying a refresh that could not reach the server. */
const RENEWAL_RETRY_MS = 15_000
const MAX_TIMEOUT_MS = 2_147_483_647

function App() {
  const [language, setLanguage] = useState<Language>('ar')
  const [route, navigate] = useRoute()
  // Filters of the dossier list, restored when going back from a dossier.
  const listSearch = useRef('')
  const currentListSearch = route.page === 'companies' ? route.search ?? '' : null
  useEffect(() => {
    if (currentListSearch !== null) listSearch.current = currentListSearch
  }, [currentListSearch])
  const [exportOpen, setExportOpen] = useState(false)
  const [snackbar, setSnackbar] = useState('')
  const { session, ended, renewalIssue } = useAuth()

  const i18n = useMemo(() => createI18nValue(language), [language])
  const { rtl, t } = i18n
  const theme = useMemo(
    () =>
      createTheme({
        direction: rtl ? 'rtl' : 'ltr',
        palette: {
          mode: 'light',
          primary: { main: '#18263d', dark: '#0f1a2c', light: '#24344f', contrastText: '#fff' },
          secondary: { main: '#e6ad20', light: '#fbf3d9', contrastText: '#18263d' },
          success: { main: '#16835d' },
          warning: { main: '#8c6510', light: '#fbf3d9', contrastText: '#fff' },
          error: { main: '#c73a32' },
          info: { main: '#315d85' },
          divider: '#e6e8ec',
          background: { default: '#f4f6f8', paper: '#fff' },
          text: { primary: '#172033', secondary: '#6d7481' },
        },
        typography: {
          fontFamily: rtl
            ? '"Noto Kufi Arabic", "Manrope", Tahoma, sans-serif'
            : '"Manrope", "Noto Kufi Arabic", "Segoe UI", Arial, sans-serif',
          button: { textTransform: 'none', fontWeight: 700 },
        },
        shape: { borderRadius: 12 },
      }),
    [rtl],
  )

  useEffect(() => {
    document.documentElement.lang = language
    document.documentElement.dir = rtl ? 'rtl' : 'ltr'
  }, [language, rtl])

  // Route guard: every page except /login needs a session; the requested page is kept as `redirect`.
  useEffect(() => {
    if (!session && route.page !== 'login') {
      const target = routeTarget(route)
      navigate({ page: 'login', redirect: target === '/' ? undefined : target }, { replace: true })
    } else if (session && route.page === 'login') {
      navigate(route.redirect ? routeFromTarget(route.redirect) : { page: 'dashboard' }, { replace: true })
    }
  }, [session, route, navigate])

  // Proactive refresh shortly before the access token expires (see refreshDelay). A new session re-arms the timer;
  // when the server cannot be reached the session is kept and the refresh retried.
  useEffect(() => {
    if (!session) return
    const delay = refreshDelay(session)
    if (delay === null) return
    let active = true
    let timer = 0
    const attempt = () => {
      void renewSession(session).then((outcome) => {
        if (active && outcome.kind === 'unavailable') timer = window.setTimeout(attempt, RENEWAL_RETRY_MS)
      })
    }
    timer = window.setTimeout(attempt, Math.min(delay, MAX_TIMEOUT_MS))
    return () => {
      active = false
      window.clearTimeout(timer)
    }
  }, [session])

  const signIn = (next: AuthSession) => {
    setExportOpen(false)
    setSnackbar('')
    if (route.page === 'login') navigate(route.redirect ? routeFromTarget(route.redirect) : { page: 'dashboard' }, { replace: true })
    startSession(next)
  }

  const signOut = () => {
    navigate({ page: 'login' })
    closeSession()
  }

  if (!session) {
    return (
      <I18nContext.Provider value={i18n}>
        <CacheProvider value={rtl ? rtlCache : ltrCache}>
          <ThemeProvider theme={theme}><CssBaseline /><div className={`app-root login-root ${rtl ? 'is-rtl' : ''}`} dir={rtl ? 'rtl' : 'ltr'}><LoginPage ended={ended} onLanguageChange={setLanguage} onSignedIn={signIn} /></div></ThemeProvider>
        </CacheProvider>
      </I18nContext.Provider>
    )
  }
  // Signed in on /login: the guard above redirects.
  if (route.page === 'login') return null

  return (
    <I18nContext.Provider value={i18n}>
      <CacheProvider value={rtl ? rtlCache : ltrCache}>
        <ThemeProvider theme={theme}>
          <CssBaseline />
          <div className={`app-root ${rtl ? 'is-rtl' : ''}`} dir={rtl ? 'rtl' : 'ltr'}>
            <Header page={route.page} profil={session.profil} onNavigate={(page) => navigate({ page })} onOpenReports={() => setExportOpen(true)} onLanguageChange={setLanguage} onSignOut={signOut} />
            <div className="main-column">
              <main className="main-content">
                {route.page === 'dashboard' && <DashboardPage onNavigate={(page) => navigate({ page })} onExport={() => setExportOpen(true)} />}
                {route.page === 'companies' && (
                  <CompaniesPage
                    search={route.search}
                    onSearchChange={(search) => navigate({ page: 'companies', search }, { keepScroll: true })}
                    onOpenDossier={(uuid) => navigate({ page: 'company-detail', uuid })}
                  />
                )}
                {route.page === 'company-detail' && <CompanyDetailPage key={route.uuid} uuid={route.uuid} onBack={() => navigate({ page: 'companies', search: listSearch.current })} notify={setSnackbar} />}
                {route.page === 'operations' && <OperationsPage />}
                <footer className="page-footer"><span>© 2026 {t('ministry')} · {t('platform')}</span><span><ShieldRounded /> {language === 'ar' ? 'منصة حكومية آمنة' : language === 'fr' ? 'Plateforme gouvernementale sécurisée' : 'Secure government platform'}</span></footer>
              </main>
            </div>
            {exportOpen && <ExportDialog onClose={() => setExportOpen(false)} />}
            <Snackbar open={Boolean(renewalIssue)} anchorOrigin={{ vertical: 'top', horizontal: 'center' }}>
              <Alert severity="warning" variant="filled" role="alert">
                {renewalIssue && (renewalIssue.status === null ? t('sessionRenewalNetwork') : t('sessionRenewalServer').replace('{status}', String(renewalIssue.status)))}
              </Alert>
            </Snackbar>
            <Snackbar open={Boolean(snackbar)} autoHideDuration={3600} onClose={() => setSnackbar('')} anchorOrigin={{ vertical: 'bottom', horizontal: rtl ? 'left' : 'right' }}>
              <Alert severity="success" variant="filled" onClose={() => setSnackbar('')}>{snackbar}</Alert>
            </Snackbar>
          </div>
        </ThemeProvider>
      </CacheProvider>
    </I18nContext.Provider>
  )
}

export default App
