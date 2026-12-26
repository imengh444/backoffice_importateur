import type { ReactNode } from 'react'

export function ProgressCounter({ icon, label, value, progress, tone }: { icon: ReactNode; label: string; value: string; progress: number; tone: string }) {
  return <div className="progress-counter"><div className={`progress-icon ${tone}`}>{icon}</div><div className="progress-copy"><span>{label}</span><strong>{value}</strong><div className="progress-track"><span className={tone} style={{ width: `${progress}%` }} /></div></div></div>
}
