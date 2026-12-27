import type { ReactNode } from 'react'

export function FieldValue({ label, value, icon, dir, mono }: { label: string; value: string; icon?: ReactNode; dir?: 'ltr' | 'rtl'; mono?: boolean }) {
  return (
    <div className="field-value">
      <span>{label}</span>
      <strong>{icon}<bdi dir={value === '—' ? undefined : dir} className={mono && value !== '—' ? 'mono' : undefined}>{value}</bdi></strong>
    </div>
  )
}
