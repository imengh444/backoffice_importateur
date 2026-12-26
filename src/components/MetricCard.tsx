import type { ReactNode } from 'react'
import { IconButton } from '@mui/material'
import { ArrowDownwardRounded, ArrowOutwardRounded, MoreHorizRounded } from '@mui/icons-material'

type MetricCardProps = { label: string; value: string; suffix?: string; change: string; icon: ReactNode; tone: string; footnote: string }

export function MetricCard({ label, value, suffix = '', change, icon, tone, footnote }: MetricCardProps) {
  return (
    <div className="metric-card">
      <div className={`metric-icon ${tone}`}>{icon}</div>
      <div className="metric-topline"><span>{label}</span><IconButton size="small"><MoreHorizRounded /></IconButton></div>
      <div className="metric-value">{value}<small>{suffix}</small></div>
      <div className="metric-foot"><span className={`metric-change ${tone}`}>{tone === 'amber' ? <ArrowDownwardRounded /> : <ArrowOutwardRounded />}{change}</span><span>{footnote}</span></div>
      <span className={`metric-decoration ${tone}`} />
    </div>
  )
}
