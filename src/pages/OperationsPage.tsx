import { Inventory2Rounded } from '@mui/icons-material'
import { PageHeading } from '../components/PageHeading'
import { EmptyState } from '../components/EmptyState'
import { useI18n } from '../i18nContext'

// No operations endpoint exists yet: the page only shows its empty state.
export function OperationsPage() {
  const { t } = useI18n()
  return (
    <>
      <PageHeading kicker={t('ministry')} title={t('operations')} subtitle={t('operationSubtitle')} icon={<Inventory2Rounded />} />
      <section className="panel list-panel">
        <div className="table-scroll">
          <table className="data-table operations-table">
            <thead><tr><th>{t('reference')} / {t('submitted')}</th><th>{t('importer')}</th><th>{t('supplier')}</th><th>{t('myProducts')}</th><th>{t('institutions')}</th><th>{t('decision')}</th><th>{t('action')}</th></tr></thead>
          </table>
          <EmptyState title={t('emptyOps')} text={t('emptyOpsText')} icon={<Inventory2Rounded />} />
        </div>
      </section>
    </>
  )
}
