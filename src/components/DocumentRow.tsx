import { DescriptionRounded, DownloadRounded } from '@mui/icons-material'
import type { Status } from '../types'
import { StatusPill } from './StatusPill'

export function DocumentRow({ name, size, status, compact = false }: { name: string; size: string; status: Status; compact?: boolean }) {
  return <div className={`document-row ${compact ? 'compact' : ''}`}><span className="document-icon"><DescriptionRounded /></span><span className="document-copy"><strong>{name}</strong><small>{size}</small></span><StatusPill status={status} /><button className="download-document" aria-label={`Download ${name}`}><DownloadRounded /></button></div>
}
