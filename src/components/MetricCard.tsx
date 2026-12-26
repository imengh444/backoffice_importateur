import type { ReactNode } from 'react'

type MetricCardProps = { label: string; value: string; suffix?: string; icon: ReactNode; tone: string; footnote: string }

export function MetricCard({ label, value, suffix = '', icon, tone, footnote }: MetricCardProps) {
  return (
    <div className="metric-card">
      <div className={`metric-icon ${tone}`}>{icon}</div>
      <div className="metric-topline"><span>{label}</span></div>
      <div className="metric-value">{value}<small>{suffix}</small></div>
      <div className="metric-foot"><span>{footnote}</span></div>
      <span className={`metric-decoration ${tone}`} />
    </div>
  )
}
