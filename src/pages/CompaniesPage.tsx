import { useState } from 'react'
import { Button, InputAdornment, TextField } from '@mui/material'
import { ArrowForwardRounded, BusinessRounded, FolderOpenRounded, KeyRounded } from '@mui/icons-material'
import { PageHeading } from '../components/PageHeading'
import { EmptyState } from '../components/EmptyState'
import { useI18n } from '../i18nContext'

type CompaniesPageProps = {
  onOpenDossier: (uuid: string) => void
}

// No list endpoint exists yet: a dossier is opened from its UUID, and the table shows its empty state.
export function CompaniesPage({ onOpenDossier }: CompaniesPageProps) {
  const { t } = useI18n()
  const [uuid, setUuid] = useState('')
  const trimmedUuid = uuid.trim()
  return (
    <>
      <PageHeading kicker={t('ministry')} title={t('companies')} subtitle={t('companySubtitle')} icon={<BusinessRounded />} />
      <section className="panel list-panel">
        <form
          className="filter-toolbar dossier-uuid-form"
          onSubmit={(event) => {
            event.preventDefault()
            if (trimmedUuid) onOpenDossier(trimmedUuid)
          }}
        >
          <TextField
            size="small"
            label={t('dossierUuidLabel')}
            placeholder={t('dossierUuidPlaceholder')}
            helperText={t('dossierUuidHint')}
            value={uuid}
            onChange={(event) => setUuid(event.target.value)}
            slotProps={{
              input: { startAdornment: <InputAdornment position="start"><KeyRounded /></InputAdornment> },
              htmlInput: { spellCheck: false, autoComplete: 'off', dir: 'ltr' },
            }}
          />
          <Button type="submit" variant="contained" disabled={!trimmedUuid} endIcon={<ArrowForwardRounded className="flip-rtl" />}>{t('openDossier')}</Button>
        </form>
        <div className="table-scroll">
          <table className="data-table">
            <thead><tr><th>{t('company')}</th><th>{t('submitted')}</th><th>{t('institutions')}</th><th>{t('decision')}</th><th>{t('action')}</th></tr></thead>
          </table>
          <EmptyState title={t('emptyDossiers')} text={t('emptyDossiersText')} icon={<FolderOpenRounded />} />
        </div>
      </section>
    </>
  )
}
