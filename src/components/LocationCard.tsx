import type { ReactNode } from 'react'
import { StorefrontRounded } from '@mui/icons-material'
import { FieldValue } from './FieldValue'
import { useI18n } from '../i18nContext'
import type { LocationView } from '../types'

export function LocationCard({ title, location, icon = <StorefrontRounded />, children }: { title: string; location: LocationView; icon?: ReactNode; children?: ReactNode }) {
  const { t } = useI18n()
  return (
    <div className="location-card">
      <div className="location-title"><span className="location-icon">{icon}</span><strong>{title}</strong><span className="location-place">{location.governorate ?? '—'}</span></div>
      <div className="location-grid">
        <FieldValue label={t('salesAddress')} value={location.address ?? '—'} />
        <FieldValue label={t('postalCode')} value={location.postalCode ?? '—'} />
        <FieldValue label={t('manager')} value={location.manager ?? '—'} />
        <FieldValue label={t('phone')} value={location.phone ?? '—'} />
      </div>
      {children}
    </div>
  )
}
