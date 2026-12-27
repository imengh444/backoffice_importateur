import { useEffect, useMemo, useRef, useState } from 'react'
import { CacheProvider } from '@emotion/react'
import createCache from '@emotion/cache'
import { prefixer } from 'stylis'
import rtlPlugin from 'stylis-plugin-rtl'
import { Alert, CssBaseline, Snackbar, ThemeProvider, createTheme } from '@mui/material'
import { ShieldRounded } from '@mui/icons-material'
import type { Language } from './i18n'
import { I18nContext, createI18nValue } from './i18nContext'
import { useRoute } from './routing'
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
  const [authenticated, setAuthenticated] = useState(true)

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

  if (!authenticated) {
    return (
      <I18nContext.Provider value={i18n}>
        <CacheProvider value={rtl ? rtlCache : ltrCache}>
          <ThemeProvider theme={theme}><CssBaseline /><div className={`app-root login-root ${rtl ? 'is-rtl' : ''}`} dir={rtl ? 'rtl' : 'ltr'}><LoginPage onLanguageChange={setLanguage} onSignIn={() => setAuthenticated(true)} /></div></ThemeProvider>
        </CacheProvider>
      </I18nContext.Provider>
    )
  }

  return (
    <I18nContext.Provider value={i18n}>
      <CacheProvider value={rtl ? rtlCache : ltrCache}>
        <ThemeProvider theme={theme}>
          <CssBaseline />
          <div className={`app-root ${rtl ? 'is-rtl' : ''}`} dir={rtl ? 'rtl' : 'ltr'}>
            <Header page={route.page} onNavigate={(page) => navigate({ page })} onOpenReports={() => setExportOpen(true)} onLanguageChange={setLanguage} onSignOut={() => setAuthenticated(false)} />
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
