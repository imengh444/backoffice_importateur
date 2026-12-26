import { StorefrontRounded } from '@mui/icons-material'
import { FieldValue } from './FieldValue'

type LocationCardProps = { title: string; governorate: string; address: string; postal: string; manager: string; labels: { address: string; postalCode: string; manager: string; phone: string } }

export function LocationCard({ title, governorate, address, postal, manager, labels }: LocationCardProps) {
  return <div className="location-card"><div className="location-title"><span className="location-icon"><StorefrontRounded /></span><strong>{title}</strong><span className="location-place">{governorate}</span></div><div className="location-grid"><FieldValue label={labels.address} value={address} /><FieldValue label={labels.postalCode} value={postal} /><FieldValue label={labels.manager} value={manager} /><FieldValue label={labels.phone} value="+216 71 XXX XXX" /></div></div>
}
